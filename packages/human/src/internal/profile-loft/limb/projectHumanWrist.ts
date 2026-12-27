import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/** Project the palm's first row onto the arm. Keep the terminal frame for drawing when a projection is missing. */
export function projectHumanWrist(
  arm: Pick<IHumanLimbTube, "placeOf" | "reach" | "bearing">, row: readonly AutoMovieVector3Tuple[],
  before: number, notes: IAutoMovieConstructionDiagnostic[],
): { readonly turns: readonly number[]; readonly end: number } {
  const missing: number[] = [];
  let end: number = arm.reach.to;
  const turns: number[] = row.map((point, index) => {
    const place: number | null = arm.placeOf(point);
    if (place === null) missing.push(index);
    else end = Math.min(end, place - before);
    return arm.bearing(point, place ?? arm.reach.to).direction;
  });
  if (missing.length) notes.push({
    node: "arm", contract: "the wrist joins the palm",
    detail: `No arm section holds ${missing.length} of ${row.length} palm points at columns ${missing.join(", ")}. Used the terminal frame for their directions.`,
  });
  return { turns, end };
}
