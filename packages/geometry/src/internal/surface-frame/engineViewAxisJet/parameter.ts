import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import { AutoMovieGeometryViewParameter } from "../../../geometry/surface/AutoMovieGeometryViewParameter";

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
  for (const key of ["origin", "u", "v"] as const)
    for (let k: number = 0; k < 3; k++) {
      first[key][k] = jet.first[key][k]! * inverse[0];
      second[key][k] =
        jet.second[key][k]! * inverse[0] * inverse[0] +
        jet.first[key][k]! * inverse[1];
    }
  return { value: jet.value, first, second };
}
