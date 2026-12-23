import type {
  IAutoMovieEnvironmentOpeningFill, IAutoMovieMovablePanel, IAutoMovieOpeningOperation, IAutoMovieVector3,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { add, scale, subtract } from "../vectors/vector3";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";

export function openingFill(
  builder: IEnvironmentBuilder, entry: string, name: string, fill: IAutoMovieEnvironmentOpeningFill,
): {
  width: number; height: number; clear: IAutoMovieVector3 | null;
  model?: IEnvironmentInput.IModel; operation?: IAutoMovieOpeningOperation;
  origins: Map<string, IAutoMovieVector3>; passable: boolean;
} {
  const origins: Map<string, IAutoMovieVector3> = new Map();
  if (fill.type === "void") return { width: fill.width, height: fill.height,
    clear: { x: fill.width, y: fill.height, z: 0 }, passable: true, origins };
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
  if (!selected.size) return { width, height, clear, model, origins, passable: !!clear };
  const panels: IAutoMovieMovablePanel[] = [];
  const opened: { panel: string; value: number }[] = [];
  let passable: boolean = !!clear;
  for (const joint of model.joints) {
    if (!selected.has(joint.id)) continue;
    const channel = joint.axes[0];
    if (joint.parent || joint.axes.length !== 1 || !channel?.range)
      throw new RangeError("A panel needs a single independent axis with measured stops");
    const [low, high] = channel.range;
    const value: number = fill.values?.[joint.id] ?? 0;
    if (value < low || value > high) throw new RangeError(`Panel ${joint.id} outside its travel`);
    const leaf = restExtent(model.scene.parts.filter((part) => joint.parts.includes(part.id)));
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
      const turn = prepareAxisAngle(axis)(value);
      const corners = [origin.x, leaf.max.x].flatMap((x) => [origin.y, leaf.max.y].map((y) => {
        const p = { x, y, z: origin.z };
        return channel.unit === "m" ? add(p, scale(axis, value)) :
          add(joint.rest.translation, rotateVector(turn, subtract(p, joint.rest.translation)));
      }));
      const eps = placeWeldDistance([...corners, leaf.min, leaf.max, clear]);
      passable &&= corners.every((p) => p.x <= clear.z - clear.x / 2 + eps) ||
        corners.every((p) => p.x >= clear.z + clear.x / 2 - eps) ||
        corners.every((p) => p.y >= clear.y - eps) || corners.every((p) => p.y <= eps);
    }
  }
  if (panels.length !== selected.size) throw new RangeError("Missing panel joint");
  const operation: IAutoMovieOpeningOperation = { panels, hardware: [],
    state: Object.values(fill.values ?? {}).some((v) => v !== 0) ? "open" : "closed",
    states: [{ id: "closed", panels: opened.map(({ panel }) => ({ panel, value: 0 })) },
      { id: "open", panels: opened }] };
  return { width, height, clear, model, origins, operation, passable };
}
