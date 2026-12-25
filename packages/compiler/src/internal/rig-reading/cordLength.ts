import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieModelLine } from "@automovie/interface";

/**
 * The length of a piece of a cord where no deviation is stated, metres.
 *
 * It is half of the length `(B / w)^(1/3)`, at which a cord of the stiffness `B` and the weight `w`
 * for each metre bends under it, so a bend has two pieces. A cord softer than that has 32 pieces.
 *
 * @param density Kilograms for each metre.
 * @param whole Length of the cord, metres.
 */
export function cordLength(
  { bend }: Pick<IAutoMovieModelLine.IMatter, "bend">,
  density: number,
  whole: number,
): number {
  return Math.max(
    AutoMovieGeometryMath.pow(bend / (density * AutoMovieGeometryGravity.STANDARD), 1 / 3) / 2,
    whole / 32,
  );
}
