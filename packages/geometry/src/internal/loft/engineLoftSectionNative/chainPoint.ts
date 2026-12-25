import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import { AutoMovieGeometryViewChain } from "../../../geometry/surface/AutoMovieGeometryViewChain";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { Direction } from "./Direction";
import { towards } from "./towards";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Read a chain's arc point at a phase, without derivatives. */
export function chainPoint(
  chain: IAutoMovieViewChain.ISection,
): IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple> {
  const read: ReturnType<typeof AutoMovieGeometryViewChain.read> =
    AutoMovieGeometryViewChain.read(chain);
  return (
    phi: number,
  ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> => {
    const at: IAutoMovieViewChain.IRead | null = read(phi);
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
