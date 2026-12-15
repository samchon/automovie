import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";

/** The identity station map, shared by every unchanged path: its input bit for bit, slope one, no bend. */
export const humanPathRunsIdentity: AutoMovieHumanPathRuns.IMap = Object.assign(
  (s: number): number => s,
  {
    jet: (s: number): [number, number, number] => [s, 1, 0],
  },
);
