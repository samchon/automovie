import type { IAirborneOwnedInstant } from "../airborne-motion/IAirborneOwnedInstant";
import { prepareAirborneOwnedInstant } from "../airborne-motion/prepareAirborneOwnedInstant";
import { smoothstep } from "../keyframes/envelopes/smoothstep";
import { TABLE_WIDTH } from "./TABLE_WIDTH";
import { symmetricTensor } from "./symmetricTensor";

/**
 * One interval of a built table: the cubic Hermite of nine scalars and their
 * slopes a knot.
 */
export function prepareTableSegment(
  times: readonly number[],
  values: Float64Array,
  slopes: Float64Array,
  k: number,
): (t: number) => IAirborneOwnedInstant {
  const start: number = times[k]!;
  const duration: number = times[k + 1]! - start;
  const a: number = TABLE_WIDTH * k;
  const b: number = a + TABLE_WIDTH;
  return (t: number): IAirborneOwnedInstant => {
    const u: number = Math.min(1, Math.max(0, (t - start) / duration));

    // The cubic Hermite basis on the unit interval.
    const h00: number = (1 + 2 * u) * (1 - u) * (1 - u);
    const h10: number = u * (1 - u) * (1 - u) * duration;
    const h01: number = smoothstep(u);
    const h11: number = u * u * (u - 1) * duration;
    function y(i: number): number {
      return (
        h00 * values[a + i]! +
        h10 * slopes[a + i]! +
        h01 * values[b + i]! +
        h11 * slopes[b + i]!
      );
    }
    return prepareAirborneOwnedInstant(symmetricTensor(y), {
      x: y(6),
      y: y(7),
      z: y(8),
    });
  };
}
