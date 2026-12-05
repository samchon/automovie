import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";
import { AutoMovieEngineLoftFrame } from "../../../geometry/AutoMovieEngineLoftFrame";

import { frame } from "./frame";

/** Express world points in the section frame at a station. */
export function local(
  chain: IAutoMovieLoftChain,
  s: number,
  points: readonly (readonly [number, number, number])[],
): [number, number][] {
  const f: IAutoMovieLoftSectionFrame = frame(chain, s);
  return points.map(
    (p: readonly [number, number, number]): [number, number] =>
      AutoMovieEngineLoftFrame.local(f, p),
  );
}
