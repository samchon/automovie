import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanChainRings,
} from "@automovie/interface";

import { HUMAN_BINDING_INPUTS_PHASES } from "./HUMAN_BINDING_INPUTS_PHASES";

/**
 * Sample the skin of a body's chains as rings.
 *
 * @param calibration The body.
 * @param names Chains to sample by name, or null for every chain.
 * @returns One record per chain, in the calibration's order.
 */
export function humanBindingInputsRings(
  calibration: IAutoMovieHumanBodyCalibration,
  names: RegExp | null,
): IAutoMovieHumanChainRings[] {
  const phases: number[] = Array.from(
    { length: HUMAN_BINDING_INPUTS_PHASES },
    (_: unknown, i: number): number => (2 * Math.PI * i) / HUMAN_BINDING_INPUTS_PHASES,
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
        return { chain: chain.name, phases: HUMAN_BINDING_INPUTS_PHASES, stations, points };
      },
    );
}
