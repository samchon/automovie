import type {
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanLimbFrameControls } from "./humanLimbFrameControls";

/**
 * Layers from sections already sampled at their stations, the slopes the
 * three-point derivative over the neighbouring layers (one-sided at the
 * ends), for a chain whose sections exist only at its layers.
 */
export function humanLimbFrameLayers(
  samples: readonly IAutoMovieHumanLimbFrame.ISample[],
  order: number,
): IAutoMovieLoftChain.ILayer[] {
  const values = samples.map(
    (s: IAutoMovieHumanLimbFrame.ISample): number[] => {
      const c = humanLimbFrameControls(s, order);
      return [
        ...c.coefficients,
        ...c.lift,
        ...s.frame.origin,
        ...s.frame.u,
        ...s.frame.v,
      ];
    },
  );
  const stations: number[] = samples.map(
    (s: IAutoMovieHumanLimbFrame.ISample): number => s.station,
  );
  const width: number = 2 * order;
  return samples.map(
    (
      s: IAutoMovieHumanLimbFrame.ISample,
      k: number,
    ): IAutoMovieLoftChain.ILayer => {
      const d: number[] = derivative(stations, values, k);
      const own: number[] = values[k]!;
      return {
        y: s.station,
        frame: s.frame,
        frameSlopes: {
          origin: [
            d[width + order]!,
            d[width + order + 1]!,
            d[width + order + 2]!,
          ],
          u: [
            d[width + order + 3]!,
            d[width + order + 4]!,
            d[width + order + 5]!,
          ],
          v: [
            d[width + order + 6]!,
            d[width + order + 7]!,
            d[width + order + 8]!,
          ],
        },
        coefficients: own.slice(0, width),
        slopes: d.slice(0, width),
        lift: own.slice(width, width + order),
        liftSlopes: d.slice(width, width + order),
      };
    },
  );
}

/**
 * Three-point derivative of a list of arrays over unequal stations.
 */
function derivative(
  s: readonly number[],
  values: readonly (readonly number[])[],
  k: number,
): number[] {
  const a: number = Math.max(0, k - 1);
  const b: number = Math.min(s.length - 1, k + 1);
  if (a === k || b === k)
    return values[k]!.map(
      (_: number, i: number): number =>
        (values[b]![i]! - values[a]![i]!) / (s[b]! - s[a]!),
    );
  const h0: number = s[k]! - s[a]!;
  const h1: number = s[b]! - s[k]!;
  return values[k]!.map(
    (v: number, i: number): number =>
      ((values[b]![i]! - v) * h0 * h0 + (v - values[a]![i]!) * h1 * h1) /
      (h0 * h1 * (h0 + h1)),
  );
}
