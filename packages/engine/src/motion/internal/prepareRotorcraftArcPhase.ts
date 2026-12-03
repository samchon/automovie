import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/** A stored integral and its local cubic reader. */
interface IPhaseSpan {
  end: number;
  at: (t: number) => number[];
}

/** Limit of the quadrature and interpolation refinement depth. */
const MAX_DEPTH: number = 12;

/**
 * Bake unwrapped rotor travel from continuous angular speeds, in radians.
 *
 * Split Simpson panels using the Richardson estimate of Gander and Gautschi
 * (2000), Adaptive Quadrature Revisited. Fit the integral with endpoint rates
 * and compare the fit to the computed integral at the midpoint. A read only
 * selects a span and evaluates its cubics.
 */
export function prepareRotorcraftArcPhase(
  end: number,
  initialSpeed: readonly number[],
  finalSpeed: readonly number[],
  speed: (t: number) => number[],
): ((t: number) => number[]) | undefined {
  const tolerance: number =
    AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE *
    AutoMovieEngineQuaternion.DEG2RAD / 2;
  const spans: IPhaseSpan[] = [];
  let accrued: number[] = initialSpeed.map((): number => 0);
  if (!bake(0, end, initialSpeed, speed(end / 2), finalSpeed, 0))
    return undefined;
  const locate: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      spans.length,
      (index: number): number => spans[index]!.end,
    );
  return (t: number): number[] => spans[locate(t)]!.at(t);

  function bake(
    from: number,
    to: number,
    first: readonly number[],
    middle: readonly number[],
    last: readonly number[],
    depth: number,
  ): boolean {
    const width: number = to - from;
    const half: number = width / 2;
    const mid: number = from + half;
    const leftTime: number = from + half / 2;
    const rightTime: number = mid + half / 2;
    if (!(from < leftTime && leftTime < mid && mid < rightTime && rightTime < to))
      return false;
    const leftMid: readonly number[] = speed(leftTime);
    const rightMid: readonly number[] = speed(rightTime);
    const cubics: ((u: number) => number)[] = [];
    const integral: number[] = [];
    for (const [i, startRate] of first.entries()) {
      const midRate: number = middle[i]!;
      const endRate: number = last[i]!;
      const left: number = ((startRate + 4 * leftMid[i]! + midRate) * half) / 6;
      const right: number = ((midRate + 4 * rightMid[i]! + endRate) * half) / 6;
      const coarse: number = ((startRate + 4 * midRate + endRate) * width) / 6;
      const correction: number = (left + right - coarse) / 15;
      const travel: number = left + right + correction;
      const cubic: (u: number) => number =
        AutoMovieEngineMath.prepareCubicHermiteValue(
          0,
          startRate,
          travel,
          endRate,
          width,
        );
      // The derivative's middle Bernstein control keeps the angle monotone.
      if (
        Math.abs(correction) > tolerance * (width / end) ||
        Math.abs(cubic(0.5) - left) > tolerance ||
        3 * travel < width * (startRate + endRate)
      )
        return (
          depth < MAX_DEPTH &&
          bake(from, mid, first, leftMid, middle, depth + 1) &&
          bake(mid, to, middle, rightMid, last, depth + 1)
        );
      cubics.push(cubic);
      integral.push(travel);
    }
    const offset: readonly number[] = accrued;
    accrued = integral.map(
      (travel: number, i: number): number => travel + offset[i]!,
    );
    spans.push({
      end: to,
      at: (t: number): number[] => {
        const u: number = (t - from) / width;
        return cubics.map(
          (cubic: (u: number) => number, i: number): number =>
            offset[i]! + cubic(u),
        );
      },
    });
    return true;
  }
}
