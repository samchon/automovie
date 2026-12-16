import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/** Cosine-rule evaluation independent of the two stored ruler readings. */
export function humanJawCircleDistance(
  jaw: IAutoMovieHumanPreparedSkinJaw.IInterincisal,
  radians: number,
): number {
  return Math.hypot(
    jaw.minimumDistance,
    jaw.diameter * Math.sin((radians - jaw.phase) / 2),
  );
}
