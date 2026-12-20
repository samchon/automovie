import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionNative,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { AutoMovieCoreViewChain } from "../../../geometry/surface/AutoMovieCoreViewChain";

import type { Direction } from "./Direction";
import { towards } from "./towards";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Read a chain's arc point at a phase, without derivatives. */
export function chainPoint(
  chain: IAutoMovieViewChain.ISection,
): IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple> {
  return (
    phi: number,
  ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> => {
    const at: IAutoMovieViewChain.IRead | null = AutoMovieCoreViewChain.read(
      chain,
      phi,
    );
    if (at === null)
      return refuseGeometry(
        "surface",
        "The split-quarter chain has no admitted phase reading.",
        { path: "$input.phase", value: phi },
      );
    const direction: IAutoMovieResult<Direction, IAutoMovieGeometryError, null> = towards(
      at.point,
    );
    return direction.success
      ? { ...direction, value: direction.value.p }
      : direction;
  };
}
