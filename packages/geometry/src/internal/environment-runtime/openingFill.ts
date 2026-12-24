import type {
  IAutoMovieEnvironmentOpeningFill, IAutoMovieMovablePanel, IAutoMovieOpeningOperation, IAutoMovieVector3,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { scale, subtract } from "../vectors/vector3";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { leafCovers } from "./leafCovers";
import { openPassage } from "./openPassage";

/**
 * Measure what fills an opening. `clear` is the passage that the model states, across
 * at `x` about `z` and up to `y`, and `passage` what its leaves leave of it as they
 * stand, or `null` for nothing.
 */
export function openingFill(
  builder: IEnvironmentBuilder, entry: string, name: string, fill: IAutoMovieEnvironmentOpeningFill,
): {
  width: number; height: number; clear: IAutoMovieVector3 | null;
  model?: IEnvironmentInput.IModel; operation?: IAutoMovieOpeningOperation;
  origins: Map<string, IAutoMovieVector3>; passage: IAutoMovieVector3 | null;
} {
  const origins: Map<string, IAutoMovieVector3> = new Map();
  if (fill.type === "void") {
    const clear: IAutoMovieVector3 = { x: fill.width, y: fill.height, z: 0 };
    return { width: fill.width, height: fill.height, clear, passage: clear, origins };
  }
  const model = builder.lookup(entry, fill.model);
  const selected = new Set(fill.joints);
  const moving = new Set(model.joints.filter((j) => selected.has(j.id)).flatMap((j) => j.parts));
  const bounds = restExtent(model.scene.parts.filter((p) => !moving.has(p.id)));
  const width: number = bounds.max.x - bounds.min.x;
  const height: number = bounds.max.y - bounds.min.y;
  const aperture = model.scene.affordances?.find((a) => a.id === fill.aperture && a.kind === "aperture");
  if (fill.aperture !== undefined && (!aperture?.width || !aperture.height))
    throw new RangeError("Missing or unmeasured aperture");
  const clear = aperture ? { x: aperture.width!, y: aperture.height!, z: aperture.frame.translation.x } : null;
  if (selected.size !== (fill.joints?.length ?? 0) || Object.keys(fill.values ?? {}).some((id) => !selected.has(id)))
    throw new RangeError("Duplicate or unknown panel drive");
  if (!selected.size) return { width, height, clear, model, origins, passage: clear };
  const panels: IAutoMovieMovablePanel[] = [];
  const opened: { panel: string; value: number }[] = [];
  const covers: ReturnType<typeof leafCovers> = [];
  const closed: ReturnType<typeof leafCovers> = [];
  for (const joint of model.joints) {
    if (!selected.has(joint.id)) continue;
    const channel = joint.axes[0];
    if (joint.parent || joint.axes.length !== 1 || !channel?.range)
      throw new RangeError("A panel needs a single independent axis with measured stops");
    const [low, high] = channel.range;
    const value: number = fill.values?.[joint.id] ?? 0;
    if (value < low || value > high) throw new RangeError(`Panel ${joint.id} outside its travel`);
    const parts = model.scene.parts.filter((part) => joint.parts.includes(part.id));
    const leaf = restExtent(parts);
    const axis = rotateVector(joint.rest.rotation, channel.direction);
    const origin = { ...leaf.min, z: (leaf.min.z + leaf.max.z) / 2 };
    const pivot = subtract(joint.rest.translation, origin);
    const factor: number = channel.unit === "deg" ? Math.PI / 180 : 1;
    const range = { min: low * factor, max: high * factor, axis };
    const element: string = selected.size === 1 ? name : name + "/" + joint.id;
    origins.set(element, origin);
    panels.push({ id: joint.id, element, width: leaf.max.x - leaf.min.x, height: leaf.max.y - leaf.min.y,
      motion: channel.unit === "deg" ? { ...range, kind: "revolute", pivot } : { ...range, kind: "prismatic" } });
    opened.push({ panel: joint.id, value: (fill.values?.[joint.id] ?? (Math.abs(low) > Math.abs(high) ? low : high)) * factor });
    if (clear) {
      const rest = joint.rest.translation;
      const { rotation } = identity();
      const moved = channel.unit === "m" ? of(scale(axis, value), rotation) :
        compose(of(rest, prepareAxisAngle(axis)(value)), of(scale(rest, -1), rotation));
      covers.push(...leafCovers(parts, moved));
      closed.push(...leafCovers(parts, identity()));
    }
  }
  if (panels.length !== selected.size) throw new RangeError("Missing panel joint");
  const operation: IAutoMovieOpeningOperation = { panels, hardware: [],
    state: Object.values(fill.values ?? {}).some((v) => v !== 0) ? "open" : "closed",
    states: [{ id: "closed", panels: opened.map(({ panel }) => ({ panel, value: 0 })) },
      { id: "open", panels: opened }] };
  return { width, height, clear, model, origins, operation, passage: clear && openPassage(clear, covers, closed) };
}
