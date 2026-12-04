import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanChainRings } from "@automovie/interface";

import { PHASES } from "./PHASES";

export function rings(
  calibration: IAutoMovieHumanBodyCalibration,
  names: RegExp | null,
): IAutoMovieHumanChainRings[] {
  const phases: number[] = Array.from(
    { length: PHASES },
    (_: unknown, i: number): number => (2 * Math.PI * i) / PHASES,
  );
  return calibration.chains
    .filter(
      (c: IAutoMovieHumanBodyCalibration["chains"][number]): boolean =>
        names === null || names.test(c.name),
    )
    .map(
      (
        chain: IAutoMovieHumanBodyCalibration["chains"][number],
      ): IAutoMovieHumanChainRings => {
        const stations: number[] = chain.layers.map(
          (l: { y: number }): number => l.y,
        );
        const points: number[] = [];
        for (const y of stations)
          for (const p of AutoMovieEngineLoftChain.ring(chain, y, phases))
            points.push(p[0], p[1], p[2]);
        return { chain: chain.name, phases: PHASES, stations, points };
      },
    );
}
