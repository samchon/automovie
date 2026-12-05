import type { IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieEngineLoftPoint } from "../../../geometry/AutoMovieEngineLoftPoint";

/** Sample a section's world points at the given phases. */
export function ring(
  chain: IAutoMovieLoftChain,
  s: number,
  phases: readonly number[],
): [number, number, number][] {
  const point: (t: number) => [number, number, number] = AutoMovieEngineLoftPoint.sampler(
    chain,
    s,
  );
  return phases.map((t: number): [number, number, number] => point(t));
}
