import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometryViewParameter } from "../../../geometry/surface/AutoMovieGeometryViewParameter";
import { composeCurvature } from "../../curve/engineViewParameter/composeCurvature";

/** Carry a station-frame jet into a selected root or angle coordinate. */
export function parameter(
  jet: IAutoMovieViewAxisJet.IJet,
  coordinate: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
): IAutoMovieViewAxisJet.IJet | null {
  if (coordinate === undefined) return jet;
  const inverse: [number, number] | null = AutoMovieGeometryViewParameter.inverseJet(
    coordinate,
    station,
  );
  if (inverse === null) return null;
  const first: IAutoMovieLoftSectionFrame = {
    origin: [0, 0, 0],
    u: [0, 0, 0],
    v: [0, 0, 0],
  };
  const second: IAutoMovieLoftSectionFrame = {
    origin: [0, 0, 0],
    u: [0, 0, 0],
    v: [0, 0, 0],
  };
  const inv0: number = inverse[0];
  const inv1: number = inverse[1];
  const inv0Sq: number = inv0 * inv0;
  for (const key of ["origin", "u", "v"] as const)
    for (let k: number = 0; k < 3; k++) {
      const rate: number = jet.first[key][k]!;
      const firstValue: number = rate * inv0;
      if (Math.abs(firstValue) === Infinity) return null;
      const secondValue: number = composeCurvature(
        jet.second[key][k]!, rate, inv0, inv1, inv0Sq,
      );
      if (Math.abs(secondValue) === Infinity) return null;
      first[key][k] = firstValue;
      second[key][k] = secondValue;
    }
  return { value: jet.value, first, second };
}
