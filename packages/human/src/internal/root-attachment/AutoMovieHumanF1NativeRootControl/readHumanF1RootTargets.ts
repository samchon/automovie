import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieHumanF1NativeRoot } from "@automovie/interface";

import { subtract } from "./subtract";
import { dot } from "./dot";
import type { V } from "./V";

/*
 * Carry both original targets by the complete wall response at their clock.
 *
 * Every changed child coordinate sums child, wall, -parent and the same
 * caliper correction in one existing twofold accumulator. Adding the
 * correction after collapsing high/low would lose its cancellation error.
 * Literal parent and held-child identities retain their original values.
 *
 * The accumulator follows Ogita, Rump and Oishi (2005), algorithms 3.1, 3.3
 * and 5.3, through the engine's existing numeric owner:
 * https://www.tuhh.de/ti3/paper/rump/OgRuOi05.pdf Its product-underflow
 * accuracy limitation remains; finite inputs do not guarantee finite
 * intermediate arithmetic. Overflowing intermediate or final accumulation
 * refuses explicitly, with no magnitude cutoff or retry. This is not a claim
 * of correctly rounded sums over all finite inputs.
 */
export function readHumanF1RootTargets(
  input: IAutoMovieHumanF1NativeRoot.ITargets,
): IAutoMovieHumanF1NativeRoot.ICurves {
  if (
    input.parent.length === 0 ||
    input.parent.length !== input.child.length ||
    input.parent.length !== input.wall.length
  )
    throw new Error("root controls need one complete paired clock");
  if (input.scale.some((value: number): boolean => value <= 0))
    throw new Error("root controls need positive caliper ratios");
  const anchor: V = input.parent[0]!;

  /*
   * Existing directional caliper correction in the original fixed basis.
   */
  function correction(point: V): V {
    if (input.scale[0] === 1 && input.scale[1] === 1) return [0, 0, 0];
    const q: V = subtract(point, anchor);
    const a: number = (input.scale[0] - 1) * dot(q, input.basis.u);
    const b: number = (input.scale[1] - 1) * dot(q, input.basis.v);
    return [0, 1, 2].map(
      (k: number): number => a * input.basis.u[k]! + b * input.basis.v[k]!,
    ) as V;
  }
  const parent: V[] = input.parent.map((point: V, clock: number): V => {
    const extra: V = correction(point);
    const base: V = input.wall[clock]!;
    return base.map((value: number, k: number): number =>
      extra[k] === 0 ? value : sum([value, extra[k]!]),
    ) as V;
  });
  const child: V[] = input.child.map((point: V, clock: number): V => {
    const extra: V = correction(point);
    const base: V = input.wall[clock]!;
    const before: V = input.parent[clock]!;
    return point.map((value: number, k: number): number =>
      base[k] === before[k] && extra[k] === 0
        ? value
        : sum([value, base[k]!, -before[k]!, extra[k]!]),
    ) as V;
  });
  return { parent, child };
}

/*
 * Accumulate at most four unchanged target terms with the engine's twofold
 * owner. Inputs and every intermediate high/low must remain finite; even a
 * finite exact final sum can exceed this nonoverflowing evaluation domain.
 * Two or four terms and one two-double buffer bound this call's resources.
 */
function sum(
  values:
    | readonly [number, number]
    | readonly [number, number, number, number],
): number {
  const accumulator: Float64Array = new Float64Array(2);
  for (const value of values) {
    AutoMovieEngineMath.addQuadraticProduct(accumulator, 0, value, 1);
    if (!(Math.abs(accumulator[0]) !== Infinity && Math.abs(accumulator[1]) !== Infinity))
      throw new Error("native root target twofold accumulation overflowed");
  }
  const value: number = accumulator[0]! + accumulator[1]!;
  if (Math.abs(value) === Infinity)
    throw new Error("native root target final accumulation overflowed");
  return value;
}
