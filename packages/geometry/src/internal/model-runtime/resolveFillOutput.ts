import type {
  IAutoMovieModelOutputFill,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { scale } from "../vectors/vector3";
import type { ModelIssues } from "./ModelIssues";
import { prepareFillRoom } from "./prepareFillRoom";

/**
 * Resolve a declared `fill` output against its built room part into a compiled
 * {@link IAutoMovieModelOutputFill}, converting `depth` (metres above the room's
 * bottom along the model's `+Y`) into the exact resting volume `share`.
 */
export function resolveFillOutput(
  part: IAutoMovieModelPart,
  to: IAutoMovieModelOutputFill | IAutoMovieModelOutputFill.IByDepth,
  path: readonly (string | number)[],
  issues: ModelIssues,
  rooms?: Map<IAutoMovieModelPart, ReturnType<typeof prepareFillRoom>>,
): IAutoMovieModelOutputFill | null {
  const { repose, density, mass } = to;
  if (repose !== undefined && (repose < 0 || repose > 90)) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to", "repose"],
      `What lies in ${part.id} needs an angle of repose between 0 and 90 degrees.`,
      repose,
    );
    return null;
  }
  if (density !== undefined && mass !== undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} cannot state both density and mass.`,
      mass,
    );
    return null;
  }
  const depth: number | undefined = "depth" in to ? to.depth : undefined;
  const shareInput: number | undefined = to.share;
  if (depth !== undefined && shareInput !== undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} cannot state both share and depth.`,
      depth,
    );
    return null;
  }
  if (depth === undefined && shareInput === undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} needs either share or depth.`,
      null,
    );
    return null;
  }
  let share: number;
  if (depth !== undefined) {
    if (depth < 0) {
      issues.tell(
        "model.output",
        "range",
        [...path, "to", "depth"],
        `What lies in ${part.id} needs a depth of at least 0.`,
        depth,
      );
      return null;
    }
    let prepared: ReturnType<typeof prepareFillRoom>;
    if (rooms !== undefined && rooms.has(part)) {
      prepared = rooms.get(part)!;
    } else {
      prepared = prepareFillRoom(part);
      rooms?.set(part, prepared);
    }
    if (!prepared) {
      issues.tell(
        "model.output",
        "range",
        [...path, "to", "depth"],
        `What lies in ${part.id} needs a closed room to measure a depth.`,
        depth,
      );
      return null;
    }
    const { room, indices, positions, up } = prepared;
    let low: number = Infinity;
    for (let i: number = 0; i < indices.length; ++i) {
      const point: number = indices[i]!;
      const height: number =
        up.x * positions[3 * point]! +
        up.y * positions[3 * point + 1]! +
        up.z * positions[3 * point + 2]!;
      if (height < low) low = height;
    }
    share = low === Infinity ? 0 : room.holds(up, scale(up, low + depth));
  } else {
    if (shareInput! < 0 || shareInput! > 1) {
      issues.tell(
        "model.output",
        "range",
        [...path, "to", "share"],
        `What lies in ${part.id} needs a resting share between 0 and 1.`,
        shareInput ?? null,
      );
      return null;
    }
    share = shareInput!;
  }
  return {
    type: "fill",
    part: part.id,
    share,
    ...(repose === undefined ? {} : { repose }),
    ...(density === undefined ? {} : { density }),
    ...(mass === undefined ? {} : { mass }),
  };
}
