import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { boundFrames } from "../frame-moving/boundFrames";
import { seenRates } from "../least-work/seenRates";
import type { RateBound } from "../mass-movement/RateBound";
import { isWhole } from "../staged-motion/isWhole";
import type { IMeasureContext } from "./IMeasureContext";
import { linkBranches } from "./linkBranches";

/** Bounds of one frame as another one sees it. */
interface IBoundSeen {
  /** Knots of what a rule reads for one of both frames, in any order. */
  readonly knots: readonly number[];

  /**
   * Bound it over a part between two cuts of `cutFrames` and these knots.
   *
   * @param distance Metres between both frames at the begin of the part.
   */
  readonly rates: (start: number, end: number, distance: number) => RateBound;
}

/**
 * Prepare to bound how one frame of a finished motion moves as another one sees it.
 *
 * Two links of one body are bounded from the lowest link that carries both. What moves that link moves both alike, so
 * neither its rates nor its knots count. Any other pair is bounded in the world.
 *
 * @returns `null` where a link follows coordinates that the motion has no curve for.
 */
export function boundSeen(
  context: Pick<IMeasureContext, "staging" | "schedule" | "motion" | "pieces" | "tracks">,
  from: IAutoMovieResolvedFrame,
  to: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IBoundSeen | null {
  if (lacksCurves(context.staging, [from, to])) return null;
  let common: IAutoMovieResolvedFrame | null = null;
  if (from.type === "fixed" && to.type === "fixed" && from.body === to.body && from.body >= 0) {
    const way = linkBranches(context.motion.bodies[from.body]!, from.link, to.link, interval);
    if (!way.parted)
      common = { type: "fixed", body: from.body, link: way.common, site: -1, transform: AutoMovieGeometryRigReadingOperations.IDENTITY };
  }
  const bounds = boundFrames(context, context.pieces, common === null ? [to] : [from, to], common ?? from);
  const ratesOf = (index: number, start: number, end: number, apart?: number): RateBound => {
    const place: Float64Array | null = bounds.bound(index, "place", start, end, apart);
    const turn: Float64Array | null = bounds.bound(index, "attitude", start, end, apart);
    if (place === null || turn === null) return null;
    // A settled landing can lose its projected heading. The origin and
    // its travel still have bounds when the relative axes do not.
    return place[1] === Infinity ? "shorter" : { place, turn };
  };
  return {
    knots: bounds.knots,
    rates: (start, end, distance) => {
      if (common === null) return ratesOf(0, start, end, distance);
      const around: RateBound = ratesOf(0, start, end);
      const there: RateBound = ratesOf(1, start, end);
      if (around === null || there === null) return null;
      return around === "shorter" || there === "shorter"
        ? "shorter"
        : seenRates(around, there, distance, end - start);
    },
  };
}

/**
 * Whether the bound could take a link for still that follows other coordinates.
 *
 * The links that were left out of a rig come after all others, and nothing writes curves for their coordinates.
 */
function lacksCurves(
  { bodies, statements }: IAutoMovieResolvedStaging,
  frames: readonly IAutoMovieResolvedFrame[],
): boolean {
  if (!bodies.some(({ rig }) => isWhole(rig))) return false;
  const follows = (frame: IAutoMovieResolvedFrame): boolean => {
    // A rule can read any link.
    if (frame.type !== "fixed") return true;
    if (frame.body < 0) return false;
    const { rig } = bodies[frame.body]!;
    return isWhole(rig) && frame.link >= rig.whole!.first.link;
  };
  // Whatever holds one of both bodies stands behind it too.
  return frames.some(follows) || statements.some(({ statement, frames: sides }) =>
    statement.type === "relation" && sides.slice(0, 2).some(follows));
}
