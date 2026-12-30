import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSlot,
  IAutoMoviePartSpace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IPartOccurrences } from "./IPartOccurrences";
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
  copyAt?: IPartOccurrences["copyAt"],
): {
  readonly compiled: IAutoMovieGeometryPartSpaceCompiled;
  readonly errors: readonly Finding[];
} {
  interface ISlotEntry {
    readonly slot: IAutoMoviePartSlot;
    readonly at: Path;
  }
  const slotByPath: Map<string, ISlotEntry> = new Map();
  const collect = (
    current: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    active: Set<IAutoMoviePartSpace>,
  ): void => {
    if (active.has(current)) return;
    active.add(current);
    for (const [i, place] of current.places.entries()) {
      const slot = place.use.slot;
      if (slot !== undefined) {
        if (place.use.copies === undefined) {
          slotByPath.set(JSON.stringify([...spacePath, place.name]), {
            slot,
            at: [...source, "places", i, "use"],
          });
        } else {
          for (const [j, copy] of place.use.copies.entries()) {
            const key = JSON.stringify([...spacePath, place.name, copy.key]);
            // The shared use still contains the authored expressions. Measure the
            // receiver with this copy's bound quantities and enclosing scale.
            slotByPath.set(key, {
              slot: copyAt?.([key])?.slot ?? slot,
              at: [...source, "places", i, "use", "copies", j],
            });
          }
        }
      }
    }
    for (const [i, child] of (current.children ?? []).entries()) {
      if ("repeat" in child && child.repeat !== undefined) {
        const { keys } = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat);
        for (const key of keys) {
          const { byKey } = child.repeat;
          const overrideSpace = byKey && Object.hasOwn(byKey, key) ? byKey[key]?.space : undefined;
          const memberSpace = overrideSpace ?? child.space;
          const memberSource =
            overrideSpace !== undefined
              ? [...source, "children", i, "repeat", "byKey", key, "space"]
              : [...source, "children", i, "space"];
          collect(
            memberSpace,
            [...spacePath, child.name, key],
            memberSource,
            active,
          );
        }
        continue;
      }
      collect(
        child.space,
        [...spacePath, child.name],
        [...source, "children", i, "space"],
        active,
      );
    }
    active.delete(current);
  };
  collect(space, [], [], new Set());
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
      occurrence.localRotation ?? occurrence.worldFrame.rotation;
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
