import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSlot,
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { checkPartSlot } from "./checkPartSlot";
import type { createSlotExtentCache } from "./createSlotExtentCache";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];

/**
 * Apply slot demand checks, name remappings and mount-port alignment across all placements of
 * a resolved part space, sharing rotated extent measurements across equal `(geometry, rotation)` pairs.
 */
export function applySpaceSlots(
  space: IAutoMoviePartSpace,
  resolved: IAutoMovieGeometryPartSpaceCompiled,
  measureExtent: ReturnType<typeof createSlotExtentCache>,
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
            slotByPath.set(JSON.stringify([...spacePath, place.name, copy.key]), {
              slot,
              at: [...source, "places", i, "use", "copies", j],
            });
          }
        }
      }
    }
    for (const [i, child] of (current.children ?? []).entries()) {
      collect(child.space, [...spacePath, child.name], [...source, "children", i, "space"], active);
    }
    active.delete(current);
  };
  collect(space, [], [], new Set());
  if (slotByPath.size === 0) return { compiled: resolved, errors: [] };

  const errors: Finding[] = [];
  let changed: boolean = false;
  const staticTransforms: Map<string, IAutoMovieTransform> = new Map();
  const occurrences = resolved.occurrences.map((occurrence) => {
    const key: string = JSON.stringify(occurrence.path);
    const entry = slotByPath.get(key);
    if (entry === undefined) return occurrence;
    const outcome = checkPartSlot(
      occurrence.compiled,
      entry.slot,
      occurrence.worldFrame.rotation,
      entry.at,
      measureExtent,
    );
    if (outcome.errors.length > 0) errors.push(...outcome.errors);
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
      if (occurrence.activeStatic) staticTransforms.set(key, nextWorldFrame);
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
  const staticParts = staticTransforms.size === 0
    ? resolved.staticParts
    : resolved.staticParts.map((part) => {
        const sep: number = part.id.indexOf(":");
        if (sep <= 0) return part;
        const prefix: string = part.id.slice(0, sep);
        const aligned = staticTransforms.get(prefix);
        if (aligned === undefined) return part;
        const occ = occurrences.find((o) => JSON.stringify(o.path) === prefix);
        if (occ === undefined) return part;
        const partId: string = part.id.slice(sep + 1);
        const orig = occ.compiled.scene.parts.find((p) => p.id === partId);
        const local: IAutoMovieRigidTransform = orig?.transform
          ? { position: orig.transform.translation, rotation: orig.transform.rotation }
          : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        const placed = AutoMovieGeometryRigidTransform.prepareCompose({
          position: aligned.translation,
          rotation: aligned.rotation,
        })(local);
        return {
          ...part,
          transform: {
            translation: placed.position,
            rotation: placed.rotation,
            scale: orig?.transform?.scale ?? { x: 1, y: 1, z: 1 },
          },
        };
      });
  return {
    compiled: { ...resolved, occurrences, staticParts },
    errors,
  };
}
