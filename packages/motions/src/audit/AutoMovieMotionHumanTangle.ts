import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanAuditModel } from "../posture/internal/HumanAuditModel";
import { HumanColliders } from "../posture/internal/HumanColliders";
import { AutoMovieMotionHumanAuditTangle } from "./internal/AutoMovieMotionHumanAuditTangle";
import { AutoMovieMotionHumanAuditTangleMargin } from "./internal/AutoMovieMotionHumanAuditTangleMargin";
import { AutoMovieMotionHumanAuditTangleModel } from "./internal/AutoMovieMotionHumanAuditTangleModel";
import { prepareMotionHumanAuditDepths } from "./internal/prepareMotionHumanAuditDepths";

/**
 * Read a posed body's parts passing into each other as the verdict report's
 * `tangle` bound reads them, so a law admits a key pose by the bound its take
 * is judged by.
 *
 * A body's tangle model (`IAutoMovieMotionHumanBody.tangle`) gives each
 * collider segment probes at its shapes' corners and along its bone, and each
 * ordered pair of segments a reference depth: the deeper of the probes' depths
 * in the rest T-pose and in the quiet stance. A pair passes into each other by
 * how far a probe lies deeper than its reference. The report refuses a pair
 * deeper than the skin's give, `AutoMovieEngineFilmTolerance.SELF` (10 mm); a
 * law keeps its own key poses within {@link ALLOWANCE}, which leaves the arm
 * solver's tolerance inside that give.
 *
 * Use {@link pairs} to check one pose whole, and {@link excess} or
 * {@link margin} for one pair of segments in a search. For clearance kept over
 * a window, use `AutoMovieMotionHumanClearance` instead. Skill and seed change
 * nothing here.
 */
export namespace AutoMovieMotionHumanTangle {
  /**
   * How far past its reference depth a probe may lie in a key pose, metres:
   * the skin's give less the arm solver's own tolerance, so whatever a law
   * admits the report admits.
   */
  export const ALLOWANCE: number = HumanAuditModel.ALLOWANCE;

  /**
   * The body's collider segments placed on posed bones, in the order of the
   * tangle model's `parts`: the segments {@link excess}, {@link margin} and
   * {@link entering} index.
   *
   * @param body The body.
   * @param bones The posed bones, world metres.
   * @returns The placed segments; a segment whose bone the pose lacks is
   *   skipped.
   */
  export function placed(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IAutoMovieMotionHumanColliders.IPlaced[] {
    return HumanColliders.placed(body, bones);
  }

  /**
   * The part a bone belongs to where several bones are one part: a hand with
   * its fingers, a foot with its toes.
   *
   * @param bone The bone.
   * @returns `leftHand`, `rightHand`, `leftFoot` or `rightFoot` for a bone of
   *   that part; the bone's own name otherwise.
   */
  export function part(bone: AutoMovieHumanoidBone): string {
    return AutoMovieMotionHumanAuditTangleModel.group(bone);
  }

  /**
   * Every pair of a posed body's segments that pass into each other beyond
   * their reference depth.
   *
   * @param body The body.
   * @param bones The posed bones, world metres.
   * @param skip Unordered pairs not to read, each keyed `a|b` with the two
   *   bone names in ascending order.
   * @param pressed Unordered pairs, keyed as in `skip`, read only beyond the
   *   given depth, metres: the give of a rest the law declares.
   * @returns The pairs, each once in its deeper direction, `seconds` zero.
   */
  export function pairs(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    skip: ReadonlySet<string> = new Set(),
    pressed: ReadonlyMap<string, number> = new Map(),
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    return AutoMovieMotionHumanAuditTangle.pose(body, bones, skip, pressed);
  }

  /**
   * The deepest any probe of segment `i` lies in segment `j` beyond its
   * reference depth there.
   *
   * @param model The body's tangle model.
   * @param placed The body's placed segments ({@link placed}).
   * @param i The segment whose probes are read.
   * @param j The segment they are read in.
   * @returns Metres; zero when no probe lies deeper.
   */
  export function excess(
    model: IAutoMovieMotionHumanAuditTangleModel.IModel,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    i: number,
    j: number,
  ): number {
    return AutoMovieMotionHumanAuditTangleModel.excess(model, placed, i, j);
  }

  /**
   * The {@link excess} of segment `i` in segment `j`, with how far the two
   * segments may still travel before it grows: a conservative-advancement
   * bound, as `fcl` certifies a motion clear between two readings.
   *
   * @param model The body's tangle model.
   * @param placed The body's placed segments ({@link placed}).
   * @param i The segment whose probes are read.
   * @param j The segment they are read in.
   * @returns `excess`, metres; and `base`, metres, such that while the two
   *   segments travel less than `base + k` in all, the excess stays at or below
   *   any `k` of zero or more.
   */
  export function margin(
    model: IAutoMovieMotionHumanAuditTangleModel.IModel,
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    i: number,
    j: number,
  ): IMargin {
    return AutoMovieMotionHumanAuditTangleMargin.own(model, placed, i, j, []);
  }

  /**
   * Every pair in which a segment of one body passes into a segment of
   * another, as the report's `partner` bound reads two people.
   *
   * @param model The first body's tangle model.
   * @param mine Its placed segments.
   * @param other The second body's tangle model.
   * @param theirs Its placed segments.
   * @returns The pairs, `a` of the first body in `b` of the second, `seconds`
   *   zero.
   */
  export function entering(
    model: IAutoMovieMotionHumanAuditTangleModel.IModel,
    mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    other: IAutoMovieMotionHumanAuditTangleModel.IModel,
    theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IAutoMovieMotionHumanAuditTangle.IPair[] {
    return AutoMovieMotionHumanAuditTangleMargin.entering(
      model,
      mine,
      other,
      theirs,
    );
  }

  /**
   * Prepare a placed segment as the one other segments' probes are read in.
   *
   * Read it for one pose only: the reader keeps the segment's placement.
   *
   * @param into The placed segment.
   * @returns A reader of how deep each probe lies in `into`: the probes in
   *   the reading segment's own frame and that placed segment, giving metres
   *   per probe, zero outside.
   */
  export function depths(
    into: IAutoMovieMotionHumanColliders.IPlaced,
  ): (
    probes: readonly IAutoMovieVector3[],
    from: IAutoMovieMotionHumanColliders.IPlaced,
  ) => Float64Array {
    const read: ReturnType<typeof prepareMotionHumanAuditDepths> =
      prepareMotionHumanAuditDepths(into);
    return (
      probes: readonly IAutoMovieVector3[],
      from: IAutoMovieMotionHumanColliders.IPlaced,
    ): Float64Array => read(probes, from);
  }

  /** A pair's excess and the travel that keeps it. */
  export interface IMargin {
    /** How deep beyond the reference the pair lies, metres; zero or more. */
    excess: number;

    /** The travel margin, metres ({@link margin}). */
    base: number;
  }
}
