import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import { lengthOf } from "../least-work/lengthOf";
import { CLOSING_ROUNDS } from "./CLOSING_ROUNDS";
import type { ILoopMeasure } from "./ILoopMeasure";
import type { IPlacedBox } from "./IPlacedBox";
import type { IRigBox } from "./IRigBox";
import { slopeLoops } from "./slopeLoops";

/**
 * Bring all loops of a rig together near a point of a box, by the least change of its
 * parameters.
 *
 * These are Newton steps on what each loop misses. A parameter counts by the square of
 * its resolution, so that all of them move the parts alike. A step ends at the ends of the
 * ranges. The steps end when every loop is closed, or when they bring the loops no nearer.
 * Each one places one pose, and so does the start.
 *
 * @param place Gives the pose at a point.
 * @param resolution Change of each parameter that moves the parts by one small length.
 * @param open Metres by which a loop may be open and count as closed.
 * @returns The nearest point that was found. It need not close the loops.
 *
 * @reference [J. Nocedal and S. J. Wright, Numerical Optimization (Springer, 2nd ed., 2006), Ch. 10.3](https://doi.org/10.1007/978-0-387-40065-5): damped Gauss-Newton (Levenberg-Marquardt) loop-closure iterations projected onto joint bounds.
 */
export function closeLoops(
  loops: readonly ILoopMeasure[],
  box: IRigBox,
  place: (at: Float64Array) => IPlacedBox,
  resolution: Float64Array,
  start: Float64Array,
  open: number,
): Float64Array {
  const { domain } = box;
  let at: Float64Array = start;
  let placed: IPlacedBox = place(at);
  let miss: readonly number[] = missOf(placed);
  for (
    let round: number = 0;
    round < CLOSING_ROUNDS && !isClosed(placed);
    ++round
  ) {
    const slopes: readonly (readonly number[])[] = slopeLoops(
      loops,
      box,
      placed,
      resolution,
    );
    const stiffness: readonly (readonly number[])[] = miss.map((_, row) =>
      miss.map((__, other) =>
        slopes.reduce((sum, slope) => sum + slope[row]! * slope[other]!, 0),
      ),
    );
    const damping: number = DAMPING *
      stiffness.reduce((sum, line, row) => sum + line[row]!, 0);
    const pulls: readonly number[] | null = AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(
      stiffness.map((line, row) =>
        line.map((value, other) => row === other ? value + damping : value),
      ),
      miss.map((value) => -value),
    );
    if (pulls === null) break;
    const next: Float64Array = at.map((value, k) => {
      const change: number = resolution[k] === Infinity
        ? 0
        : resolution[k]! * pulls.reduce((sum, pull, row) => sum + pull * slopes[k]![row]!, 0);
      return Math.min(Math.max(value + change, domain[k]!.from), domain[k]!.to);
    });
    const there: IPlacedBox = place(next);
    const left: readonly number[] = missOf(there);
    if (!(lengthOf(left) < lengthOf(miss))) break;
    at = next;
    placed = there;
    miss = left;
  }
  return at;

  function isClosed({ swept: { frames } }: IPlacedBox): boolean {
    return loops.every((loop) => loop.read(frames) <= open);
  }
  function missOf({ swept: { frames } }: IPlacedBox): readonly number[] {
    return loops.flatMap((loop) => loop.miss(frames));
  }
}

/** Share of the stiffness of all directions that is added to each, so that a direction that is always kept asks for nothing. */
const DAMPING: number = 1e-12;
