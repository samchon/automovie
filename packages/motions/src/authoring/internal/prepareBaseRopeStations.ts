import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Lay the changing hand stations of an upright rope climb in world metres.
 *
 * Start with the right hand at `upper` and the left one stride below it.
 * Keep the upright rope planner's alternating passes for whole strides.
 * At a fractional end, move the leading hand first, then the other. Both
 * hands finish one stride apart, and the pair advances by exactly `rise`.
 * Prepare one station per hand move. Playback only reads the fitted keys.
 */
export function prepareBaseRopeStations(
  upper: number,
  stride: number,
  rise: number,
): readonly IStation[] {
  if (rise === 0) return [];
  const lower: number = upper - stride;
  if (stride <= 0 || lower === upper)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rope.step",
      value: stride,
      reason: "the rope stride must separate the two hand stations",
      fix: "give the rope a positive grip spacing in metres",
    });

  const direction: number = rise > 0 ? 1 : -1;
  const opening: number = rise > 0 ? upper : lower;
  const terminal: number = opening + rise;
  let leading: AutoMovieHumanSide = rise > 0 ? "right" : "left";
  let current: number = opening;
  const stations: IStation[] = [];
  const passes: number = Math.floor(Math.abs(rise) / stride);
  for (let i: number = 1; i <= passes; ++i) {
    const height: number = opening + direction * i * stride;
    if (direction * (height - terminal) > 0) break;
    leading = opposite(leading);
    current = height;
    stations.push({ side: leading, height });
  }
  if (current !== terminal)
    stations.push(
      { side: leading, height: terminal },
      { side: opposite(leading), height: terminal - direction * stride },
    );
  return stations;
}

/** A new height for one hand while the other keeps its last station. */
interface IStation {
  side: AutoMovieHumanSide;
  height: number;
}

/** The other hand on the line. */
function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
