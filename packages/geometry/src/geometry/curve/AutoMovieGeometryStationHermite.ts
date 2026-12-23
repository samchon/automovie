
import { flattenSectionFrame } from "../../internal/station-hermite/flattenSectionFrame";
import { interpolateStationHermite } from "../../internal/station-hermite/interpolateStationHermite";
import { interpolateStationHermiteComponent } from "../../internal/station-hermite/interpolateStationHermiteComponent";
import { isFramedLoftLayer } from "../../internal/station-hermite/isFramedLoftLayer";
import { prepareLoftFrameEnd } from "../../internal/station-hermite/prepareLoftFrameEnd";
import { prepareStationHermiteWeights } from "../../internal/station-hermite/prepareStationHermiteWeights";
import { unflattenSectionFrame } from "../../internal/station-hermite/unflattenSectionFrame";
import type { IAutoMovieLoftChain } from "../loft/IAutoMovieLoftChain";
import type { IAutoMovieStationHermite } from "./IAutoMovieStationHermite";
import type { IAutoMovieLoftSectionFrame } from "../loft/IAutoMovieLoftSectionFrame";

/**
 * Interpolation of a chain's values between two principal layers from their
 * values and station derivatives.
 *
 * A layer that carries first derivatives only is joined by the cubic Hermite
 * rule; two layers that both carry second derivatives as well are joined by the
 * quintic Hermite rule
 *
 * ```text
 * f(u) = H0 f_a + H1 H f'_a + H2 H^2 f''_a + H3 H^2 f''_b + H4 H f'_b + H5 f_b
 * ```
 *
 * With `u = (s - s_a) / H` and the quintic basis H0 .. H5, which matches value,
 * slope and curvature at both layers. A natural cubic spline's interval is a
 * cubic, which the quintic rule reproduces exactly from the spline's own
 * derivatives, so expanding a feature chain with second derivatives changes no
 * interval of the spline; it only lets an interval end on a neighbour's
 * derivatives (a shared key, a cap's end key), which the redesign plan's
 * section 2 requires for C2 joins.
 */
export namespace AutoMovieGeometryStationHermite {
  /**
   * Weights of `[f_a, f'_a, f''_a, f''_b, f'_b, f_b]` for the value or a
   * station derivative at unit parameter u of an interval of width H.
   *
   * The slope and curvature weights already include their factors H and H^2,
   * and the derivative weights the chain rule's `1 / H^order`, so a value is
   * the plain weighted sum of the six arrays. The cubic rule puts zero on both
   * curvatures.
   *
   * @param u Unit parameter in `[0, 1]`.
   * @param H Interval width in station units.
   * @param order 0 for the value, 1 or 2 for the station derivative.
   * @param quintic Whether both layers carry curvatures.
   */
  export function weights(
    u: number,
    H: number,
    order: 0 | 1 | 2,
    quintic: boolean,
  ): number[] {
    return prepareStationHermiteWeights(H, order, quintic)(u);
  }

  /**
   * Prepare the weights for a fixed interval and derivative order.
   *
   * @param H Interval width in station units.
   * @param order 0 for the value, 1 or 2 for the station derivative.
   * @param quintic Whether both layers carry curvatures.
   * @returns The weights at a unit parameter in `[0, 1]`.
   */
  export function prepareWeights(
    H: number,
    order: 0 | 1 | 2,
    quintic: boolean,
  ): (u: number) => number[] {
    return prepareStationHermiteWeights(H, order, quintic);
  }

  /**
   * Interpolated array between two layer ends at the given weights.
   *
   * @param a Lower layer's end.
   * @param b Upper layer's end.
   * @param w Weights from {@link weights}.
   */
  export function combine(
    a: IAutoMovieStationHermite.IEnd,
    b: IAutoMovieStationHermite.IEnd,
    w: readonly number[],
  ): number[] {
    return interpolateStationHermite(a, b, w);
  }

  /**
   * One component of {@link combine}, without its array.
   *
   * @param a Lower layer's end.
   * @param b Upper layer's end.
   * @param w Weights from {@link weights}.
   * @param k The component's index.
   * @returns The interpolated component.
   */
  export function component(
    a: IAutoMovieStationHermite.IEnd,
    b: IAutoMovieStationHermite.IEnd,
    w: readonly number[],
    k: number,
  ): number {
    return interpolateStationHermiteComponent(a, b, w, k);
  }

  /**
   * Whether a layer has both a frame and first frame derivatives; second
   * derivatives remain optional.
   */
  export function framed(layer: IAutoMovieLoftChain.ILayer): boolean {
    return isFramedLoftLayer(layer);
  }

  /**
   * A layer's plane as one array `[origin, u, v]` of nine numbers, with its
   * slopes and curvatures, for interpolation component by component.
   */
  export function frameEnd(
    layer: IAutoMovieLoftChain.ILayer,
  ): IAutoMovieStationHermite.IEnd {
    return prepareLoftFrameEnd(layer);
  }

  /**
   * A plane, or a plane derivative, as nine `[origin, u, v]` numbers.
   *
   * @param frame The plane.
   * @returns The fresh array, the inverse of {@link unflat}.
   */
  export function flat(frame: IAutoMovieLoftSectionFrame): number[] {
    return flattenSectionFrame(frame);
  }

  /**
   * Plane of nine `[origin, u, v]` numbers; interpolated axes are preserved
   * without renormalization.
   */
  export function unflat(x: readonly number[]): IAutoMovieLoftSectionFrame {
    return unflattenSectionFrame(x);
  }
}
