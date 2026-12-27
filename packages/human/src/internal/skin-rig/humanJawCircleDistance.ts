import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/** Distance between the edges of the incisors at a turn of the jaw, millimetres. */
export function humanJawCircleDistance(
  jaw: Pick<IAutoMovieHumanPreparedSkinJaw, "phase" | "minimumDistance" | "diameter">,
  radians: number,
): number {
  return AutoMovieGeometryMath.hypot(
    jaw.minimumDistance,
    jaw.diameter * AutoMovieGeometryMath.sin((radians - jaw.phase) / 2),
  );
}
