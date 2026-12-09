import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { layerEquineBreathingArchetype } from "../internal/quadruped-anatomy/layerEquineBreathingArchetype";
import type { AutoMovieArchetypeQuadrupedGait } from "./AutoMovieArchetypeQuadrupedGait";

/**
 * An equid's breathing, a layer over any of its rides: the barrel's displayed
 * girth swells and shrinks with each breath and the nostrils flare, the rider's
 * and harness's contacts riding the moving barrel.
 *
 * At the canter and gallop each breath is locked 1:1 to the stride (Lafortuna
 * et al. 1996, J Exp Biol 166:19): the girth is fullest at the left fore's
 * landing, as expiration runs through the forelimbs' stance, so the breath's
 * phase is that hoof's place between its landings, read from the ride's own
 * instants. At other gaits and at a halt the breath runs on its own clock at
 * the rest rate (MSD Veterinary Manual), raised after an authored effort: the
 * rate and the depth start at the effort's peak and fall monotonically on a
 * minimum-jerk curve to the rest values over the effort's recovery time, the
 * clock being the closed-form integral of that rate. The girth swing grows both
 * semi-axes of the barrel's oval by the same length through the trunk's scale
 * across its axis, as a breathing joint's; every part and contact the barrel
 * carries (saddle, girth, harness, rider contacts) moves out with its surface
 * by the same growth, so none separates from it or sinks into it. The
 * nostrils, where the head has them, widen through their scale on each breath
 * in proportion to the rate. Every part keeps its rest geometry, and the
 * animal its rest record, convex cells and mass. The depths and the flare are
 * authored.
 */
export namespace AutoMovieArchetypeEquineBreathing {
  /** An effort the horse recovers from. */
  export interface IEffort {
    /** Film second the recovery starts, when the effort ends. */
    from: number;

    /** Seconds the breathing takes to fall back to rest. */
    duration: number;

    /**
     * The breathing rate at the recovery's start, breaths per minute, at least
     * the rest rate.
     */
    rate: number;

    /**
     * The girth swing at the recovery's start, metres of radius, at least the
     * rest depth.
     */
    depth: number;
  }

  /** What the layer is told about the ride. */
  export interface IOptions {
    /** The gait the ride starts in. */
    gait: AutoMovieArchetypeQuadrupedGait.Gait;

    /** The efforts recovered from, not overlapping; none breathes at rest. */
    efforts?: readonly IEffort[];
  }

  /** One second's breath. */
  export interface IBreath {
    /** The cycle's phase in [0, 1), zero at the girth's fullest. */
    phase: number;

    /** Breaths per minute. */
    rate: number;

    /** The girth swing, metres of radius. */
    depth: number;

    /** Whether the breath is locked to the stride. */
    locked: boolean;
  }

  /** The breathing ride. */
  export interface IRide<
    Id extends string,
    D extends string,
  > extends AutoMovieArchetypeRide.IRide<Id, D> {
    /** The breath at a film second. */
    breath(t: number): IBreath;
  }

  /**
   * Layer breathing over an equid's ride.
   *
   * @param animal The equid at rest, as its producer built it.
   * @param ride Any ride of it.
   * @param options The ride's first gait and the efforts.
   * @returns The breathing ride.
   * @throws {AutoMovieArchetypeRefusal} For an effort whose window is not
   *   positive, whose rate or depth is below rest, or that overlaps another.
   */
  export function layer<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    ride: AutoMovieArchetypeRide.IRide<Id, D>,
    options: IOptions,
  ): IRide<Id, D> {
    return layerEquineBreathingArchetype<Id, D>(animal, ride, options);
  }
}
