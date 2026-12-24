import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSectionPhase } from "../../../geometry/loft/IAutoMovieLoftSectionPhase";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { Direction } from "./Direction";
import { locate } from "./locate";
import { polarPhase } from "./polarPhase";
import { direction } from "./types/direction";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Prepare the phase reader of prepared conic geometry. */
export function phaseFrom(
  geometry: IAutoMovieViewConic.ICurve,
): IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionPhase> {
  if (geometry.failure !== null) {
    const failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> =
      refuseGeometry("surface", `Native value source: ${geometry.failure}`);
    return (): IAutoMovieResult<IAutoMovieLoftSectionPhase, IAutoMovieGeometryError, null> => failure;
  }
  return (
    phi: number,
  ): IAutoMovieResult<IAutoMovieLoftSectionPhase, IAutoMovieGeometryError, null> => {
    const ray: IAutoMovieResult<IAutoMovieViewConic.IRay, IAutoMovieGeometryError, null> = locate(
      geometry,
      phi,
    );
    if (!ray.success) return ray;
    const at: IAutoMovieResult<Direction, IAutoMovieGeometryError, null> = direction(
      ray.value,
    );
    return at.success
      ? { ...at, value: polarPhase(at.value, ray.value.radial) }
      : at;
  };
}
