import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { addScaled, dot, length, subtract } from "../vectors/vector3";
import { closedMoments } from "../vessel-contents/closedMoments";
import type { IVesselRoom } from "../vessel-contents/IVesselRoom";
import type { IFillKnot } from "./IFillKnot";
import { prepareSectionTravel } from "./prepareSectionTravel";

/**
 * Choose the shares at which a room is weighed, rising from 0 to 1.
 *
 * Readers mix the masses and first moments of two neighbours in proportion to the share.
 * The centre of such a mixture stays within `POLICY.maxRelativePosition` of the largest
 * extent of the room along its axes. Its second moments about the middle of the room miss by at
 * most what they change when all contents move by that distance. {@link prepareSectionTravel}
 * bounds both over every height between the neighbours, so no share there is cut to accept them.
 *
 * In a straight vessel of height H the bound of the centre between shares a and b is
 * H (b - a)² / (2 (a + b)). Shares that rise as squares of equal steps keep it below
 * H / n² for n steps, which gives {@link STEPS}. Other rooms are divided further between
 * the square roots of the shares where a bound asks for it.
 *
 * @param rest Share at which the contents rest, from 0 to 1. The mass of a link counts them
 *   there, so it gets a row of its own and no mixture.
 */
export function fillKnots(
  room: Pick<IVesselRoom, "cut">,
  surfaceOf: (share: number) => AutoMovieGeometryVesselContents.ISurface,
  rest: number,
): readonly IFillKnot[] {
  const top: AutoMovieGeometryVesselContents.ISurface = surfaceOf(1);
  const whole: AutoMovieGeometryVesselContents.ICut = room.cut(top);
  const { widest, middle, reach } = extentsOf(whole.walls);
  const limit: number = AutoMovieGeometryTolerance.POLICY.maxRelativePosition * widest;
  const travel: ReturnType<typeof prepareSectionTravel> =
    prepareSectionTravel(whole.walls, top.normal, middle, reach);
  const full: IFillKnot = knotOf(1, top, whole);
  const empty: IFillKnot = { share: 0, height: surfaceOf(0).height, moments: closedMoments([]) };
  const knots: IFillKnot[] = [empty];
  let left: IFillKnot = empty;
  for (let step: number = 1; step <= STEPS; ++step) {
    const root: number = step / STEPS;
    const right: IFillKnot = step === STEPS ? full : weigh(root * root);
    if (rest > left.share && rest < right.share) {
      const resting: IFillKnot = weigh(rest);
      divide(left, resting);
      left = resting;
    }
    divide(left, right);
    left = right;
  }
  return knots;

  /** Add the knots after `a` up to `b`. */
  function divide(a: IFillKnot, b: IFillKnot): void {
    if (misses(a, b)) {
      const root: number = (Math.sqrt(a.share) + Math.sqrt(b.share)) / 2;
      const share: number = root * root;
      // Neighbouring binary64 shares have nothing between them to weigh.
      if (share > a.share && share < b.share) {
        const middle: IFillKnot = weigh(share);
        divide(a, middle);
        divide(middle, b);
        return;
      }
    }
    knots.push(b);
  }

  /**
   * Whether a mixture of two knots can miss the contents at some share between them by too much.
   *
   * The moments per full mass grow with the share `s` at the rate of the section's own moments per
   * area. Where these differ by at most `d` between the shares `a` and `b`, a moment per mass misses
   * by at most `d (s - a) (b - s) / (s (b - a))`, which is greatest at the root of `a b`.
   */
  function misses(a: IFillKnot, b: IFillKnot): boolean {
    const along: number = missAlong(a, b, top.normal);
    if (along > limit) return true;
    const [low, high]: readonly [number, number] = [Math.sqrt(a.share), Math.sqrt(b.share)];
    const most: number = (high - low) / (high + low);
    const { center, second } = travel(a.height, b.height);
    // The square of a distance of at most `reach` changes by at most twice that for each metre moved.
    return hypotBinary64(along, most * center) > limit || most * second > 2 * reach * limit;
  }

  function weigh(share: number): IFillKnot {
    const surface: AutoMovieGeometryVesselContents.ISurface = surfaceOf(share);
    return knotOf(share, surface, room.cut(surface));
  }
}

/** Weigh what one cut encloses. */
function knotOf(
  share: number,
  { height }: AutoMovieGeometryVesselContents.ISurface,
  { walls, lid }: AutoMovieGeometryVesselContents.ICut,
): IFillKnot {
  return { share, height, moments: closedMoments([...walls, ...lid]) };
}

/** Least whole number of steps n with 1 / n² below `POLICY.maxRelativePosition`. */
const STEPS: number =
  Math.floor(1 / Math.sqrt(AutoMovieGeometryTolerance.POLICY.maxRelativePosition)) + 1;

/**
 * Bound how far the centre of a mixture of two knots lies along the normal from the true centre
 * at any share between them, metres.
 *
 * The first moment per full mass grows with the share at the rate of the surface's height, which
 * only rises. Up to a share s it misses the chord by at most (s - a) times the distance between
 * the mean rate and the rate at a, and by (b - s) times the distance to the rate at b. The centre
 * divides that miss by s, and the two limits meet at its greatest value.
 */
function missAlong(a: IFillKnot, b: IFillKnot, normal: IAutoMovieVector3): number {
  const span: number = b.share - a.share;
  const mean: number = dot(normal, addScaled(
    b.moments.centroid,
    subtract(b.moments.centroid, a.moments.centroid),
    a.share / span,
  ));
  const [before, after]: readonly [number, number] = [mean - a.height, b.height - mean];
  if (before <= 0 || after <= 0) return 0;
  // Both limits are equal at this way from a to b.
  const way: number = after / (before + after);
  return (before * way * span) / (a.share + way * span);
}

/** The largest extent of a surface along the axes of the room, its middle and half its diagonal, metres. */
function extentsOf(points: Float64Array): {
  readonly widest: number;
  readonly middle: IAutoMovieVector3;
  readonly reach: number;
} {
  const [low, high]: readonly IAutoMovieVector3[] = [Math.min, Math.max].map((pick) => {
    const end = (axis: number): number => {
      let found: number = points[axis]!;
      for (let at: number = axis; at < points.length; at += 3) found = pick(found, points[at]!);
      return found;
    };
    return { x: end(0), y: end(1), z: end(2) };
  });
  const size: IAutoMovieVector3 = subtract(high!, low!);
  return {
    widest: Math.max(size.x, size.y, size.z),
    middle: addScaled(low!, size, 0.5),
    reach: length(size) / 2,
  };
}
