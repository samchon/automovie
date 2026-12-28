import type { IWayPart } from "./IWayPart";

/**
 * Write a curve over another parameter that follows the old one straight between borders.
 *
 * Each cubic stays one, cut at the borders, so no value is changed.
 *
 * @param width Numbers of one value.
 * @param borders The new parameter and the old one at each border, both in rising order.
 */
export function remapPart(
  { times, coefficients }: IWayPart, width: number, borders: readonly (readonly [at: number, was: number])[],
): IWayPart {
  const placed: { readonly times: number[]; readonly coefficients: number[] } = {
    times: [borders[0]![0]],
    coefficients: [],
  };
  let first: number = 0;
  for (let border: number = 1; border < borders.length; ++border) {
    const [[at, was], [next, end]] = [borders[border - 1]!, borders[border]!];
    const pace: number = (end - was) / (next - at);
    while (first + 1 < times.length && times[first + 1]! <= was) ++first;
    for (let piece: number = first; piece + 1 < times.length && times[piece]! < end; ++piece) {
      const from: number = Math.max(was, times[piece]!);
      const to: number = Math.min(end, times[piece + 1]!);
      if (to <= from) continue;
      const shift: number = from - times[piece]!;
      for (let c: number = 0; c < width; ++c) {
        const [k0, k1, k2, k3]: readonly number[] = coefficients.slice(
          4 * (width * piece + c),
          4 * (width * piece + c) + 4,
        );
        placed.coefficients.push(
          k0! + shift * (k1! + shift * (k2! + shift * k3!)),
          pace * (k1! + shift * (2 * k2! + 3 * shift * k3!)),
          pace * pace * (k2! + 3 * shift * k3!),
          pace * pace * pace * k3!,
        );
      }
      placed.times.push(to === end ? next : at + (to - was) / pace);
    }
  }
  return placed;
}
