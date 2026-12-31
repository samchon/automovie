import type {
  IAutoMovieModelOutputFill,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";
import { checkFillAmount } from "./checkFillAmount";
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
  const before: number = issues.errors.length;
  if (repose !== undefined && (repose < 0 || repose > 90)) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to", "repose"],
      `What lies in ${part.id} needs an angle of repose between 0 and 90 degrees.`,
      repose,
    );
  }
  if (density !== undefined && mass !== undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} cannot state both density and mass.`,
      mass,
    );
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
  }
  if (depth === undefined && shareInput === undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} needs either share or depth.`,
      null,
    );
  }
  if (depth !== undefined && depth < 0)
    issues.tell("model.output", "range", [...path, "to", "depth"],
      `What lies in ${part.id} needs a depth of at least 0.`, depth);
  if (shareInput !== undefined && (shareInput < 0 || shareInput > 1))
    issues.tell("model.output", "range", [...path, "to", "share"],
      `What lies in ${part.id} needs a resting share between 0 and 1.`, shareInput);

  // Only retained outputs reach modelFills. Check an omitted output's
  // independent weight fields here, without preparing a room for it.
  function omit(): null {
    if (density !== undefined) checkFillAmount("density", density, part.id, path, issues);
    if (mass !== undefined) checkFillAmount("mass", mass, part.id, path, issues);
    return null;
  }
  if (issues.errors.length !== before) return omit();
  let share: number;
  if (depth !== undefined) {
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
      return omit();
    }
    share = prepared.shareAtDepth(depth);
  } else {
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
