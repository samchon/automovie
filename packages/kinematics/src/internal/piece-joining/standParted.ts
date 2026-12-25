import type {
  IAutoMovieResolvedParted,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { startParted } from "./startParted";

/**
 * Let the links that are off when their body begins stay where they were left.
 *
 * What moves by itself is laid over this from the second at which it runs. So a link that nothing moves
 * lies there for all of the time.
 *
 * @param pieces Entries over the whole time of their bodies.
 * @returns The same entries where nothing was off.
 */
export function standParted(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  pieces: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const off: readonly IAutoMovieResolvedParted[] = startParted(
      bodies[one.body]!.start,
    );
    if (off.length === 0) return one;
    return {
      ...one,
      parted: off.map(({ link, frame: { position, rotation } }) => ({
        link,
        place: standCurve(
          "place",
          [position.x, position.y, position.z],
          one.interval,
        ),
        attitude: standCurve(
          "attitude",
          [rotation.x, rotation.y, rotation.z, rotation.w],
          one.interval,
        ),
      })),
    };
  });
}
