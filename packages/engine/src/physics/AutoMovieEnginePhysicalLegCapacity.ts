import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { physicalLegCapacityIntersect } from "../internal/physical-leg-capacity/physicalLegCapacityIntersect";
import { physicalLegCapacityRegion } from "../internal/physical-leg-capacity/physicalLegCapacityRegion";
import { preparePhysicalLegCapacityCompute } from "../internal/physical-leg-capacity/preparePhysicalLegCapacityCompute";

/** The centre-of-pressure region the feet's capacities leave. */
export namespace AutoMovieEnginePhysicalLegCapacity {
  /**
   * Prepare the largest normal force a support leg holds at a point.
   *
   * The force `f n` turns each joint axis `e` by `f e · ((p - o) × n)`,
   * which its motor holds up to that direction's cap (`τ = Jᵀ f`; Herzog et
   * al. 2016, 2.1). It is the per-foot force bound of whole-body controllers
   * (MIT Cheetah-Software `ConvexMPCLocomotion` `maxForce`; Chen et al. 2022
   * `f_max`), read from the leg's own strengths at its pose.
   *
   * @param prepared The profile, the leg's chain root to foot, and the floor's
   *   unit normal, up when absent.
   * @param prepared The profile; the leg's chain, root to foot; and the floor's
   *   unit normal, up when absent.
   * @returns The reader of the force in newtons; infinite when no joint
   *   bounds it.
   * @returns From the body's segments and the point the force acts at, world
   *   metres, the force, newtons; infinite when no joint bounds it.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (input: IInput) => number {
    return preparePhysicalLegCapacityCompute(prepared);
  }

  /** The leg a force is bounded for. */
  export interface IPrepareInput {
    /** The profile whose joint limits bound the force. */
    profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">;

    /** The leg's chain of segment names, root to foot. */
    chain: readonly string[];

    /** The floor's unit normal; up when absent. */
    normal?: IAutoMovieVector3;
  }

  /** The body's pose and the point the leg's force acts at. */
  export interface IInput {
    /** Each body segment's pose by its index in the profile, world metres. */
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[];

    /** The point the force acts at, world metres. */
    point: IAutoMovieVector3;
  }

  /**
   * Read where the centre of pressure may lie within every foot's share.
   *
   * A foot bounded by `c < 1` admits `(1 - w) r + w q` with `w <= c`, `r` on
   * the other feet's hull and `q` on its outline; the support hull is cut by
   * each such bound. One foot, or no bound, leaves the support as it is.
   *
   * @param feet Each bearing foot's outline points, world metres, and the
   *   largest share of the vertical force it may carry.
   * @returns The region, a convex polygon, or undefined when nothing bounds it
   *   or the bounds leave nothing.
   */
  export function region(
    feet: readonly IRegionFeetItem[],
  ): IAutoMovieVector3[] | undefined {
    return physicalLegCapacityRegion(feet);
  }

  /**
   * Intersect two convex floor polygons.
   *
   * Clips the first by each edge of the second, toward its centroid
   * (Sutherland and Hodgman 1974).
   */
  export function intersect(
    first: readonly IAutoMovieVector3[],
    second: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return physicalLegCapacityIntersect(first, second);
  }

  /** One element of the `feet` argument of `region`. */
  export interface IRegionFeetItem {
    /** The bearing foot's outline points, world metres. */
    points: readonly IAutoMovieVector3[];

    /** The foot's largest vertical force share; one or more is unbounded. */
    share: number;
  }
}
