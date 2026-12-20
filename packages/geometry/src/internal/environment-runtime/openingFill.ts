import type {
  IAutoMovieEnvironmentOpeningFill, IAutoMovieMovablePanel, IAutoMovieOpeningOperation, IAutoMovieVector3,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";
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
  const fixed = new Set(model.fixed);
  const bounds = restExtent(model.scene.parts.filter((p) => fixed.has(p.id)));
  const width: number = bounds.max.x - bounds.min.x;
  const height: number = bounds.max.y - bounds.min.y;
  const aperture = model.scene.affordances?.find((a) => a.id === fill.aperture && a.kind === "aperture");
  if (fill.aperture !== undefined && (!aperture?.width || !aperture.height))
    throw new RangeError("Missing or unmeasured aperture");
  const clear = aperture ? { x: aperture.width!, y: aperture.height!, z: aperture.frame.translation.x } : null;
  const selected = new Set(fill.joints);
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
    const pivot = subtract(joint.rest.translation, leaf.min);
    const factor: number = channel.unit === "deg" ? Math.PI / 180 : 1;
    const range = { min: low * factor, max: high * factor, axis };
    const element: string = selected.size === 1 ? name : name + "/" + joint.id;
    origins.set(element, leaf.min);
    panels.push({ id: joint.id, element, width: leaf.max.x - leaf.min.x, height: leaf.max.y - leaf.min.y,
      motion: channel.unit === "deg" ? { ...range, kind: "revolute", pivot } : { ...range, kind: "prismatic" } });
    opened.push({ panel: joint.id, value: (value || high || low) * factor });
    passable &&= channel.unit === "deg" ? Math.abs(value) >= 90 : Math.abs(value) >= leaf.max.x - leaf.min.x;
  }
  if (panels.length !== selected.size) throw new RangeError("Missing panel joint");
  const operation: IAutoMovieOpeningOperation = { panels, hardware: [],
    state: Object.values(fill.values ?? {}).some((v) => v !== 0) ? "open" : "closed",
    states: [{ id: "closed", panels: opened.map(({ panel }) => ({ panel, value: 0 })) },
      { id: "open", panels: opened }] };
  return { width, height, clear, model, origins, operation, passable };
}
