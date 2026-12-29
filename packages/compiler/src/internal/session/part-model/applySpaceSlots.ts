import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartSlot,
  IAutoMoviePartSpace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISlotCheckOutcome } from "./ISlotCheckOutcome";
import { checkPartSlot } from "./checkPartSlot";
import type { createSlotExtentCache } from "./createSlotExtentCache";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

const IDENTITY_ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Apply slot demand checks, name remappings and mount-port alignment across all placements of
 * a resolved part space, sharing rotated extent measurements across equal `(geometry, rotation)` pairs.
 */
export function applySpaceSlots(
  space: IAutoMoviePartSpace,
  resolved: IAutoMovieGeometryPartSpaceCompiled,
  measureExtent: ReturnType<typeof createSlotExtentCache>,
  prepared?: ReadonlyMap<string, ISlotCheckOutcome>,
): {
  readonly compiled: IAutoMovieGeometryPartSpaceCompiled;
  readonly errors: readonly Finding[];
} {
  interface ISlotEntry {
    readonly slot: IAutoMoviePartSlot;
    readonly at: Path;
    /** Placement rotation in its receiving space, when computable without aim resolution. */
    readonly localRotation: IAutoMovieQuaternion | undefined;
    /** Enclosing receiving space's world rotation, when known from ancestor frames. */
    readonly spaceWorldRotation: IAutoMovieQuaternion | undefined;
  }
  const slotByPath: Map<string, ISlotEntry> = new Map();
  const collect = (
    current: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    spaceWorldRotation: IAutoMovieQuaternion | undefined,
    active: Set<IAutoMoviePartSpace>,
  ): void => {
    if (active.has(current)) return;
    active.add(current);
    for (const [i, place] of current.places.entries()) {
      const slot = place.use.slot;
      if (slot !== undefined) {
        const placeRot =
          place.frame !== undefined ? declaredFrameRotation(place.frame) : undefined;
        if (place.use.copies === undefined) {
          slotByPath.set(JSON.stringify([...spacePath, place.name]), {
            slot,
            at: [...source, "places", i, "use"],
            localRotation: placeRot,
            spaceWorldRotation,
          });
        } else {
          for (const [j, copy] of place.use.copies.entries()) {
            const copyRot = copy.frame === undefined
              ? IDENTITY_ROTATION
              : declaredFrameRotation(copy.frame);
            const localRotation =
              placeRot !== undefined && copyRot !== undefined
                ? AutoMovieGeometryQuaternion.multiply(placeRot, copyRot)
                : undefined;
            slotByPath.set(JSON.stringify([...spacePath, place.name, copy.key]), {
              slot,
              at: [...source, "places", i, "use", "copies", j],
              localRotation,
              spaceWorldRotation,
            });
          }
        }
      }
    }
    for (const [i, child] of (current.children ?? []).entries()) {
      if ("repeat" in child && child.repeat !== undefined) {
        const { keys } = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat);
        for (const key of keys) {
          const overrideSpace = child.repeat.byKey?.[key]?.space;
          const memberSpace = overrideSpace ?? child.space;
          const memberSource =
            overrideSpace !== undefined
              ? [...source, "children", i, "repeat", "byKey", key, "space"]
              : [...source, "children", i, "space"];
          collect(
            memberSpace,
            [...spacePath, child.name, key],
            memberSource,
            undefined,
            active,
          );
        }
        continue;
      }
      const childRot = child.frame !== undefined ? declaredFrameRotation(child.frame) : undefined;
      const nextSpaceWorldRot =
        spaceWorldRotation !== undefined && childRot !== undefined
          ? AutoMovieGeometryQuaternion.multiply(spaceWorldRotation, childRot)
          : undefined;
      collect(
        child.space,
        [...spacePath, child.name],
        [...source, "children", i, "space"],
        nextSpaceWorldRot,
        active,
      );
    }
    active.delete(current);
  };
  collect(space, [], [], IDENTITY_ROTATION, new Set());
  if (slotByPath.size === 0) return { compiled: resolved, errors: [] };

  const errors: Finding[] = [];
  let changed: boolean = false;
  // Map full generated static part IDs (`${JSON.stringify(path)}:${orig.id}`) directly to
  // their aligned world transforms so colon-bearing placement names never mis-split.
  const staticPartRewrites: Map<string, IAutoMovieTransform> = new Map();
  const occurrences = resolved.occurrences.map((occurrence) => {
    const key: string = JSON.stringify(occurrence.path);
    const entry = slotByPath.get(key);
    if (entry === undefined) return occurrence;
    const localRotation: IAutoMovieQuaternion =
      entry.localRotation ??
      (entry.spaceWorldRotation !== undefined
        ? AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(entry.spaceWorldRotation),
            occurrence.worldFrame.rotation,
          )
        : occurrence.worldFrame.rotation);
    const aligned = prepared?.get(key);
    const outcome = aligned ?? checkPartSlot(
      occurrence.compiled,
      entry.slot,
      localRotation,
      entry.at,
      measureExtent,
    );
    if (aligned) {
      for (const error of aligned.errors)
        errors.push({ ...error, segments: [...entry.at, ...error.segments] });
      const maxSize = entry.slot.demand?.maxSize;
      if (maxSize !== undefined) {
        const measured = checkPartSlot(
          occurrence.compiled, { demand: { maxSize } }, localRotation, entry.at, measureExtent,
        );
        errors.push(...measured.errors);
      }
    } else if (outcome.errors.length > 0) errors.push(...outcome.errors);
    let nextWorldFrame: IAutoMovieTransform = occurrence.worldFrame;
    let nextPartFrame = occurrence.partFrame;
    if (outcome.mountPort !== undefined) {
      const mountRigid: IAutoMovieRigidTransform = {
        position: outcome.mountPort.restFrame.translation,
        rotation: outcome.mountPort.restFrame.rotation,
      };
      const invMount = AutoMovieGeometryRigidTransform.inverse(mountRigid);
      const composed = AutoMovieGeometryRigidTransform.prepareCompose({
        position: occurrence.worldFrame.translation,
        rotation: occurrence.worldFrame.rotation,
      })(invMount);
      nextWorldFrame = {
        translation: composed.position,
        rotation: composed.rotation,
        scale: occurrence.worldFrame.scale,
      };
      nextPartFrame = {
        xyz: [composed.position.x, composed.position.y, composed.position.z],
        xyzw: [composed.rotation.x, composed.rotation.y, composed.rotation.z, composed.rotation.w],
      };
      // The mounted assembly already supplied its aligned static geometry. Keep
      // the public model in its own frame and expose the transform separately.
      if (occurrence.activeStatic && !aligned) {
        const composeAligned = AutoMovieGeometryRigidTransform.prepareCompose({
          position: nextWorldFrame.translation,
          rotation: nextWorldFrame.rotation,
        });
        for (const orig of outcome.compiled.scene.parts) {
          const local: IAutoMovieRigidTransform = orig.transform
            ? { position: orig.transform.translation, rotation: orig.transform.rotation }
            : { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROTATION };
          const placed = composeAligned(local);
          staticPartRewrites.set(`${key}:${orig.id}`, {
            translation: placed.position,
            rotation: placed.rotation,
            scale: orig.transform?.scale ?? { x: 1, y: 1, z: 1 },
          });
        }
      }
      changed = true;
    }
    if (outcome.compiled !== occurrence.compiled) changed = true;
    if (outcome.compiled === occurrence.compiled && nextWorldFrame === occurrence.worldFrame)
      return occurrence;
    return {
      ...occurrence,
      worldFrame: nextWorldFrame,
      partFrame: nextPartFrame,
      compiled: outcome.compiled,
    };
  });

  if (!changed) return { compiled: resolved, errors };
  const staticParts = staticPartRewrites.size === 0
    ? resolved.staticParts
    : resolved.staticParts.map((part) => {
        const rewrite = staticPartRewrites.get(part.id);
        return rewrite === undefined ? part : { ...part, transform: rewrite };
      });
  return {
    compiled: { ...resolved, occurrences, staticParts },
    errors,
  };
}

/**
 * Compute the pure local rotation of an authored part frame when all numeric components are
 * already bound and it does not require aim resolution.
 * Returns `undefined` when any component is an unbound expression or references an aim target.
 */
function declaredFrameRotation(
  frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>,
): IAutoMovieQuaternion | undefined {
  if (!("type" in frame)) {
    const [x, y, z, w] = frame.xyzw;
    if (
      typeof x !== "number" ||
      typeof y !== "number" ||
      typeof z !== "number" ||
      typeof w !== "number"
    ) {
      return undefined;
    }
    return AutoMovieGeometryQuaternion.normalize({ x, y, z, w });
  }
  if (frame.type === "turns") {
    let q: IAutoMovieQuaternion = IDENTITY_ROTATION;
    for (const turn of frame.turns) {
      if (typeof turn.degrees !== "number") return undefined;
      const axis: IAutoMovieVector3 =
        turn.axis === "x"
          ? { x: 1, y: 0, z: 0 }
          : turn.axis === "y"
            ? { x: 0, y: 1, z: 0 }
            : { x: 0, y: 0, z: 1 };
      q = AutoMovieGeometryQuaternion.multiply(
        q,
        AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(turn.degrees),
      );
    }
    return AutoMovieGeometryQuaternion.normalize(q);
  }
  // Facing frame: only evaluate locally when both `out` and optional `along` are literal numeric vectors.
  if ("to" in frame.out) return undefined;
  if (frame.along !== undefined && "to" in frame.along) return undefined;
  const [ox, oy, oz] = frame.out;
  if (typeof ox !== "number" || typeof oy !== "number" || typeof oz !== "number") {
    return undefined;
  }
  const [axRaw, ayRaw, azRaw] = frame.along ?? [1, 0, 0];
  if (typeof axRaw !== "number" || typeof ayRaw !== "number" || typeof azRaw !== "number") {
    return undefined;
  }
  const outLen: number = AutoMovieGeometryMath.hypot(ox, oy, oz);
  const alongLen: number = AutoMovieGeometryMath.hypot(axRaw, ayRaw, azRaw);
  if (!(outLen > 0) || !(alongLen > 0)) return undefined;
  const yx: number = ox / outLen;
  const yy: number = oy / outLen;
  const yz: number = oz / outLen;
  const ax: number = axRaw / alongLen;
  const ay: number = ayRaw / alongLen;
  const az: number = azRaw / alongLen;
  const d: number = ax * yx + ay * yy + az * yz;
  const px: number = ax - d * yx;
  const py: number = ay - d * yy;
  const pz: number = az - d * yz;
  const pLen: number = AutoMovieGeometryMath.hypot(px, py, pz);
  if (!(pLen > 1e-9)) return undefined;
  const xx: number = px / pLen;
  const xy: number = py / pLen;
  const xz: number = pz / pLen;
  const zx: number = xy * yz - xz * yy;
  const zy: number = xz * yx - xx * yz;
  const zz: number = xx * yy - xy * yx;
  return basisToQuaternion(xx, xy, xz, yx, yy, yz, zx, zy, zz);
}

/** Convert an orthonormal right-handed column basis `(x, y, z)` to a unit quaternion. */
function basisToQuaternion(
  m00: number, m10: number, m20: number,
  m01: number, m11: number, m21: number,
  m02: number, m12: number, m22: number,
): IAutoMovieQuaternion {
  const trace: number = m00 + m11 + m22;
  if (trace > 0) {
    const s: number = Math.sqrt(trace + 1) * 2;
    return AutoMovieGeometryQuaternion.normalize({
      x: (m21 - m12) / s,
      y: (m02 - m20) / s,
      z: (m10 - m01) / s,
      w: 0.25 * s,
    });
  }
  if (m00 > m11 && m00 > m22) {
    const s: number = Math.sqrt(1 + m00 - m11 - m22) * 2;
    return AutoMovieGeometryQuaternion.normalize({
      x: 0.25 * s,
      y: (m01 + m10) / s,
      z: (m02 + m20) / s,
      w: (m21 - m12) / s,
    });
  }
  if (m11 > m22) {
    const s: number = Math.sqrt(1 + m11 - m00 - m22) * 2;
    return AutoMovieGeometryQuaternion.normalize({
      x: (m01 + m10) / s,
      y: 0.25 * s,
      z: (m12 + m21) / s,
      w: (m02 - m20) / s,
    });
  }
  const s: number = Math.sqrt(1 + m22 - m00 - m11) * 2;
  return AutoMovieGeometryQuaternion.normalize({
    x: (m02 + m20) / s,
    y: (m12 + m21) / s,
    z: 0.25 * s,
    w: (m10 - m01) / s,
  });
}
