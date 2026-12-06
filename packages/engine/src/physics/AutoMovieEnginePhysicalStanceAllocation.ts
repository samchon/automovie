import type { IAutoMovieVector3 } from "@automovie/interface";
import { lawPhysicalStanceAllocation } from "../internal/physical-stance/lawPhysicalStanceAllocation";
import { preparePhysicalStanceAllocationAllocate } from "../internal/physical-stance/preparePhysicalStanceAllocationAllocate";

/**
 * The stance's centre-of-pressure law and support allocation.
 *
 * The support goes to capture, the torso's moment and convergence.
 */
export namespace AutoMovieEnginePhysicalStanceAllocation {
  /**
   * The law's command `u = ξ + k (ξ - ξ_ref)`, trimmed by the integral's bias.
   *
   * The pivot the pendulum's force aims through when nothing trims it (Hof et
   * al. 2005; Pratt et al., M2V2; Stephens 2011, Eq. 5.31).
   */
  export function law(
    capture: IAutoMovieVector3,
    reference: IAutoMovieVector3,
    bias?: ILawBias,
  ): IAutoMovieVector3 {
    return lawPhysicalStanceAllocation(capture, reference, bias);
  }

  /**
   * Share the support between capture, the trunk and convergence, in order.
   *
   * The centre of pressure `p` stays on the support; the pivot `u` of the
   * force `m ω² (c - u)` may leave it, linear momentum before angular (Lee
   * and Goswami 2012). `ξ_eff = ξ + ω k / (m g)` moves as
   * `ξ_eff' = ω (ξ - p)`, so `p` holds it (Koolen et al., Corollary 3):
   *
   * 1. Capture: `p` is not behind `ξ_eff` along its offset from the reference.
   * 2. Trunk: `p` is nearest `u_law + δ`, `δ = (M_z, -M_x) / F_y`, on the
   *    shrunken polygon, or the support once `ξ_eff` passes it; `u = p - δ`.
   *    Held feet leave little posture freedom, so the trunk precedes
   *    convergence.
   * 3. Convergence: `u_law` takes what is left, the trimmed term.
   *
   * 2b. Between the shrunken edge and the support, convergence precedes the
   * trunk: `u = u_law` and `p` takes the trunk's offset as room allows. The
   * pivot passes `p` only as far as the hip strategy reaches; without one,
   * `u · n >= ξ · n` keeps `ξ' = ω (ξ - u)` from carrying `ξ` out.
   *
   * Always `|u - p| F_y` stays within the stance hips' room (`hipRoom`). Past
   * the support, `p` sits at the nearest edge, and a hip strategy sets the
   * pivot's offset out while the trunk spins up and back while it brakes
   * (Hofmann et al. 2009; Pratt et al. 2006).
   *
   * @param input The capture point with spin, its reference, the command,
   *   the trunk offset, the shrunken polygon and support, the hip pivot
   *   offset and the pivot bound, metres.
   * @param input The capture point with spin, its reference and the law's
   *   command, world metres; the trunk's offset delta, metres; the shrunken
   *   polygon and the support, world metres; the hip strategy's signed pivot
   *   offset along an outward direction, metres, or undefined for none; and the
   *   farthest the pivot may lie from the centre of pressure along a horizontal
   *   direction, metres, absent for no bound.
   * @returns The centre of pressure, the pivot, and whether the command was
   *   trimmed.
   */
  export function prepareAllocate(): (input: IAllocateInput) => IAllocateResult {
    return preparePhysicalStanceAllocationAllocate();
  }

  /** The `bias` argument of `law`. */
  export interface ILawBias {
    /** The integral's bias along world x, metres. */
    x: number;

    /** The integral's bias along world z, metres. */
    z: number;
  }

  /** The `input` argument of `allocate`. */
  export interface IAllocateInput {
    /** The capture point with the body's spin, world metres. */
    capture: IAutoMovieVector3;

    /** The capture point's reference, world metres. */
    reference: IAutoMovieVector3;

    /** The law's command `u_law`, world metres (`law`). */
    command: IAutoMovieVector3;

    /** The trunk's offset delta from the pivot, metres. */
    offset: IAutoMovieVector3;

    /** The shrunken support polygon, world metres. */
    shrunken: readonly IAutoMovieVector3[];

    /** The support polygon, world metres. */
    support: readonly IAutoMovieVector3[];

    /** The hip strategy's signed outward pivot offset, metres, if any. */
    hip?: (direction: IAutoMovieVector3) => number | undefined;

    /**
     * The pivot's farthest distance from the centre of pressure, metres.
     *
     * Along a horizontal unit direction; absent for no bound.
     */
    bound?: (direction: IAutoMovieVector3) => number;
  }

  /** The result of `allocate`. */
  export interface IAllocateResult {
    /** The centre of pressure p, on the support, world metres. */
    pressure: IAutoMovieVector3;

    /** The centroidal moment pivot u, world metres. */
    pivot: IAutoMovieVector3;

    /** Whether the pivot was trimmed from the law's command. */
    clamped: boolean;

    /**
     * The outward unit direction the stance hips release the trunk along.
     *
     * Present only when the hip strategy passed the support's edge.
     */
    strategy?: IAutoMovieVector3;
  }
}
