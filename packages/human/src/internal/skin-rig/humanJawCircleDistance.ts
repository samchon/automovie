import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/** Distance between the edges of the incisors at a turn of the jaw, millimetres. */
export function humanJawCircleDistance(
  jaw: Pick<IAutoMovieHumanPreparedSkinJaw, "phase" | "minimumDistance" | "diameter">,
  radians: number,
): number {
  return Math.hypot(
    jaw.minimumDistance,
    jaw.diameter * Math.sin((radians - jaw.phase) / 2),
  );
}
