import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

interface IProjection {
  readonly turns: readonly number[];
  readonly end: number;
  /** Arm station for each palm column, available only for an ordered loop. */
  readonly stations?: readonly number[];
}

/** Project the palm's first row onto the arm. Keep the terminal frame for drawing when a projection is missing. */
export function projectHumanWrist(
  arm: Pick<IHumanLimbTube, "placeOf" | "reach" | "bearing">, row: readonly AutoMovieVector3Tuple[],
  before: number, notes: IAutoMovieConstructionDiagnostic[],
): IProjection {
  const missing: number[] = [];
  const stations: number[] = [];
  let end: number = arm.reach.to;
  const turns: number[] = row.map((point, index) => {
    const place: number | null = arm.placeOf(point);
    if (place === null) missing.push(index);
    else {
      end = Math.min(end, place - before);
      stations.push(place);
    }
    return arm.bearing(point, place ?? arm.reach.to).direction;
  });
  if (missing.length) notes.push({
    node: "arm", contract: "the wrist joins the palm",
    detail: `No arm section holds ${missing.length} of ${row.length} palm points at columns ${missing.join(", ")}. Used the terminal frame for their directions.`,
  });
  else if (turns.length >= 3) {
    // Each column must follow its neighbour once round the wrist.
    // Retain the physical columns on failure. Sorting them here would
    // exchange palm landmarks and disguise a crossed span.
    let winding = 0;
    const folded: number[] = [];
    for (let i = 0; i < turns.length; ++i) {
      const next = (i + 1) % turns.length;
      const delta = AutoMovieGeometryMath.shortestDegrees(turns[next]! - turns[i]!);
      if (!(delta > 0 && delta < 180)) folded.push(i);
      winding += delta;
    }
    if (!folded.length && Math.round(winding / 360) === 1) return { turns, end, stations };
    if (row.some((p) => p.some((x, k) => x !== row[0]![k])))
      notes.push({
        node: "arm", contract: "the wrist joins the palm",
        detail: `Palm bearings sweep ${winding} degrees with folded spans after columns ${folded.join(", ") || "none"}.`,
      });
  }
  return { turns, end };
}
