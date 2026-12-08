import type { IAutoMovieHumanMetacarpalArch } from "@automovie/interface";

import { humanMetacarpalArchRadius } from "./humanMetacarpalArchRadius";

/**
 * Points of the dorsal arc between two angles about the metacarpal axis,
 * angle 0 toward the thumb along `b` and increasing toward the back of the
 * hand (`-c`).
 *
 * @param input The arch's inputs.
 * @param from First angle, radians.
 * @param to Last angle, radians.
 * @param count Points, at least 2.
 */
export function humanMetacarpalArchArc(
  input: IAutoMovieHumanMetacarpalArch.IInput,
  from: number,
  to: number,
  count: number,
): IAutoMovieHumanMetacarpalArch.ArcResult {
  const r: number = humanMetacarpalArchRadius(input);
  return Array.from(
    { length: count },
    (_: unknown, k: number): [number, number] => {
      const a: number = from + ((to - from) * k) / (count - 1);
      return [
        input.centre[0] + r * Math.cos(a),
        input.centre[1] - r * Math.sin(a),
      ];
    },
  );
}
