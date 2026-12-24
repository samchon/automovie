import type {
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningOperation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { scale, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { leafCovers } from "./leafCovers";
import { openPassage } from "./openPassage";

/**
 * Measure what fills an opening. `clear` is the passage that the model states, across
 * at `x` about `z` and up to `y`, and `passage` what its leaves leave of it as they
 * stand, or `null` for nothing. A leaf whose joint cannot drive it stands fixed.
 *
 * @param at Where the opening declares its fill.
 */
export function openingFill(
  builder: IEnvironmentBuilder, entry: string, name: string, fill: IAutoMovieEnvironmentOpeningFill,
  at: readonly (string | number)[],
): {
  width: number; height: number; clear: IAutoMovieVector3 | null;
  model?: IEnvironmentInput.IModel; operation?: IAutoMovieOpeningOperation;
  origins: Map<string, IAutoMovieVector3>; passage: IAutoMovieVector3 | null;
} {
  const origins: Map<string, IAutoMovieVector3> = new Map();
  if (fill.type === "void") {
    const clear: IAutoMovieVector3 = { x: fill.width, y: fill.height, z: 0 };
    return {
      width: fill.width,
      height: fill.height,
      clear,
      passage: clear,
      origins,
    };
  }
  const model = builder.lookup(entry, fill.model);
  const tell = (reason: string): void => builder.report(
    new EnvironmentFault(at, reason),
  );
  const named = new Set(fill.joints);
  if (
    named.size !== (fill.joints?.length ??
    0) ||
    Object.keys(fill.values ?? {}).some((
    id,
  ) => !named.has(id))
  )
    tell("Duplicate or unknown panel drive");
  const selected = new Set<string>();
  for (const joint of model.joints) {
    if (!named.delete(joint.id)) continue;
    if (!joint.parent && joint.axes.length === 1 && joint.axes[0]!.range)
      selected.add(joint.id);
    else tell("A panel needs a single independent axis with measured stops");
  }
  if (named.size) tell("Missing panel joint");
  const moving = new Set(
    model.joints.filter((j) => selected.has(j.id)).flatMap((j) => j.parts),
  );
  const bounds = restExtent(model.scene.parts.filter((p) => !moving.has(p.id)));
  const width: number = bounds.max.x - bounds.min.x;
  const height: number = bounds.max.y - bounds.min.y;
  const aperture = model.scene.affordances?.find(
    (a) => a.id === fill.aperture && a.kind === "aperture",
  );
  if (fill.aperture !== undefined && (!aperture?.width ||
    !aperture.height))
    tell("Missing or unmeasured aperture");
  const clear = aperture?.width && aperture.height
    ? { x: aperture.width, y: aperture.height, z: aperture.frame.translation.x }
    : null;
  if (!selected.size)
    return { width, height, clear, model, origins, passage: clear };
  const panels: IAutoMovieMovablePanel[] = [];
  const opened: { panel: string; value: number }[] = [];
  const covers: ReturnType<typeof leafCovers> = [];
  const closed: ReturnType<typeof leafCovers> = [];
  for (const joint of model.joints) {
    if (!selected.has(joint.id)) continue;
    const channel = joint.axes[0];
    if (!channel?.range) continue;
    const [low, high] = channel.range;
    // The pose of the leaf stops there too, and names the value that lies past it.
    const stop = (value: number): number => Math.min(
      high,
      Math.max(low, value),
    );
    const asked: number | undefined = fill.values?.[joint.id];
    const value: number = stop(asked ?? 0);
    const parts = model.scene.parts.filter((part) =>
      joint.parts.includes(part.id),
    );
    const leaf = restExtent(parts);
    const axis = rotateVector(joint.rest.rotation, channel.direction);
    const origin = { ...leaf.min, z: (leaf.min.z + leaf.max.z) / 2 };
    const pivot = subtract(joint.rest.translation, origin);
    const factor: number = channel.unit === "deg" ? Math.PI / 180 : 1;
    const range = { min: low * factor, max: high * factor, axis };
    const element: string = selected.size === 1 ? name : name + "/" + joint.id;
    origins.set(element, origin);
    panels.push({
      id: joint.id,
      element,
      width: leaf.max.x - leaf.min.x,
      height: leaf.max.y - leaf.min.y,
      motion: channel.unit === "deg"
        ? { ...range, kind: "revolute", pivot }
        : { ...range, kind: "prismatic" },
    });
    opened.push({
      panel: joint.id,
      value: (asked === undefined ? Math.abs(low) > Math.abs(high) ? low : high : value) * factor,
    });
    if (clear) {
      const rest = joint.rest.translation;
      const { rotation } = identity();
      const moved = channel.unit === "m"
        ? of(scale(axis, value), rotation)
        : compose(
            of(rest, prepareAxisAngle(axis)(value)),
            of(scale(rest, -1), rotation),
          );
      covers.push(...leafCovers(parts, moved));
      closed.push(...leafCovers(parts, identity()));
    }
  }

  const operation: IAutoMovieOpeningOperation = {
    panels,
    hardware: [],
    state: Object.values(fill.values ?? {}).some((v) => v !== 0)
      ? "open"
      : "closed",
    states: [
      { id: "closed", panels: opened.map(({ panel }) => ({ panel, value: 0 })) },
      { id: "open", panels: opened },
    ],
  };
  return {
    width,
    height,
    clear,
    model,
    origins,
    operation,
    passage: clear && openPassage(clear, covers, closed),
  };
}
