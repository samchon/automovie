import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICurveSpread } from "./ICurveSpread";
import type { ISpinSpread } from "./ISpinSpread";
import { spreadProduct } from "./spreadProduct";

/**
 * Bound the turn that `spinCurve` gives over a span, from the bound of its four numbers.
 *
 * With `P = Q / |Q|²` the turning speed is `2 vec(Q' P*)`. The inversion `P` changes by exactly
 * `|Q - R| / (|Q| |R|)`, and a direction by at most `pi / 2` times what `Q` changes over its length. A rotation
 * turns by twice the angle of its four numbers.
 *
 * @param state The four numbers in the middle of the span, their rates and the rates of these.
 * @param change How far they can be from there.
 * @returns Infinities where the four numbers may lose their length.
 */
export function spreadAttitude(
  state: readonly [Float64Array, Float64Array, Float64Array],
  { value, rate, bend }: ICurveSpread,
): ISpinSpread {
  if (value === 0 && rate === 0 && bend === 0) return { angle: 0, turning: 0, turningRate: 0 };
  const [size, speed, gain]: readonly number[] = state.map(([x, y, z, w]) =>
    AutoMovieGeometryMath.hypot(x!, y!, z!, w!),
  );
  const least: number = size! - value;
  if (least <= 0) return { angle: Infinity, turning: Infinity, turningRate: Infinity };
  const inverse: number = 1 / size!;
  const inverseOff: number = value / (size! * least);
  const turning: number = 2 * spreadProduct(speed!, rate, inverse, inverseOff);
  const twice: number = 2 * speed! * inverse;
  return {
    angle: Math.PI * value * inverse,
    turning,
    // The change of the length takes the turning speed times `2 Q' . P`, which has the same bound.
    turningRate: 2 * spreadProduct(gain!, bend, inverse, inverseOff) +
      spreadProduct(twice, turning, twice, turning),
  };
}
