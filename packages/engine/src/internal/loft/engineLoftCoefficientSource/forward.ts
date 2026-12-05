import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import { AutoMovieEngineViewParameter } from "../../../geometry/AutoMovieEngineViewParameter";

/**
 * Read the station's forward jet from the stable inverse map.
 *
 * Returns `null` at a singularity.
 */
export function forward(
  parameter: IAutoMovieConstructionOutlineParameter,
  station: number,
): [number, number] | null {
  const inverse: [number, number] | null =
    AutoMovieEngineViewParameter.inverseJet(parameter, station);
  if (inverse === null || inverse[0] === 0) return null;
  const result: [number, number] = [
    1 / inverse[0],
    -inverse[1] / inverse[0] / inverse[0] / inverse[0],
  ];
  return result;
}
