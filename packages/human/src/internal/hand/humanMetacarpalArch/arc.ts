import type { IAutoMovieHumanMetacarpalArch } from "@automovie/interface";

import { radius } from "./radius";

export function arc(
  input: IAutoMovieHumanMetacarpalArch.IInput,
  from: number,
  to: number,
  count: number,
): IAutoMovieHumanMetacarpalArch.ArcResult {
  const r: number = radius(input);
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
