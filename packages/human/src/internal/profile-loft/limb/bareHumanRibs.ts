import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { shapeHumanLimb } from "./shapeHumanLimb";

/**
 * Section of the trunk without the muscles that lie beside the ribs.
 *
 * @param radii From the middle to the skin at whole degrees, without the breasts.
 * @param muscles Those muscles as the skin carries them.
 * @reference ANSUR 1988 (NATICK/TR-89/044), chest breadth (32): "Breast tissue and latissimus dorsi muscle tissue are NOT included in this
 *   measurement if they extend beyond the rib cage."
 */
export function bareHumanRibs(
  radii: Float64Array, place: number, muscles: readonly shapeHumanLimb.ILift[],
): Float64Array {
  if (muscles.length === 0) return radii;
  const bare: Float64Array = Float64Array.from(radii);
  apply(bare, place, muscles);
  return bare;
}

export namespace bareHumanRibs {
  /**
   * Read changing chest trials at the fixed levels of a single fit. The
   * marks never move during the fit. Each deduction keeps its own rounding
   * and the Gaussian tails beyond the cutoff of the visible skin.
   */
  export function prepare(
    muscles: readonly shapeHumanLimb.ILift[],
  ): (radii: Float64Array, place: number, span: (r: Float64Array, along: 0) => number) => number {
    const terms = new Map<number, Float64Array>();
    const bare = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
    return (radii: Float64Array, place: number, span: (r: Float64Array, along: 0) => number): number => {
      bare.set(radii);
      const known = terms.get(place);
      if (known) {
        let k = 0;
        for (let m = 0; m < muscles.length; ++m)
          for (let i = 0; i < bare.length; ++i)
            bare[i] = bare[i]! - known[k++]!;
      } else {
        const values = new Float64Array(bare.length * muscles.length);
        apply(bare, place, muscles, values);
        terms.set(place, values);
      }
      return span(bare, 0);
    };
  }
}

/** Remove each lift in drawing order, optionally retaining it for the next trial. */
function apply(
  bare: Float64Array, place: number, muscles: readonly shapeHumanLimb.ILift[], values?: Float64Array,
): void {
  let k = 0;
  let previous: number | undefined;
  let priorHeight = 0;
  let priorWidth = 0;
  let priorAlong = 0;
  for (const [{ place: at, direction, above, below, width }, height] of muscles) {
    const along: number = (place - at) / (place < at ? above : below);
    // On a whole-degree tape the two signed offsets square to the
    // same value. A fractional centre can round the differences on its
    // two sides differently, so keep the original subtraction there.
    if (bare.length === 360 && Number.isInteger(direction) && Math.abs(direction) <= 360) {
      const centre = (direction + 360) % 360;
      if (values && previous !== undefined && priorHeight === height && priorWidth === width && priorAlong === along) {
        // The previous muscle left an entire turn in drawing order.
        // Rotate that turn but still subtract the two tails separately.
        let source = (previous - centre + 360) % 360;
        for (let i = 0; i < 360; ++i) {
          const lift = values[k - 360 + source]!;
          bare[i] = bare[i]! - lift;
          values[k + i] = lift;
          if (++source === 360) source = 0;
        }
      } else {
        for (let d = 0; d <= 180; ++d) {
          const round = d / width;
          const lift = height * AutoMovieGeometryMath.exp(-along * along - round * round);
          const right = (centre + d) % 360;
          bare[right] = bare[right]! - lift;
          if (values) values[k + right] = lift;
          if (d === 0 || d === 180) continue;
          const left = (centre - d + 360) % 360;
          bare[left] = bare[left]! - lift;
          if (values) values[k + left] = lift;
        }
      }
      previous = centre;
      priorHeight = height;
      priorWidth = width;
      priorAlong = along;
      k += 360;
      continue;
    }
    previous = undefined;
    for (let i: number = 0; i < bare.length; ++i) {
      const round: number = AutoMovieGeometryMath.shortestDegrees(i - direction) / width;
      const lift = height * AutoMovieGeometryMath.exp(-along * along - round * round);
      bare[i] = bare[i]! - lift;
      if (values) values[k++] = lift;
    }
  }
}
