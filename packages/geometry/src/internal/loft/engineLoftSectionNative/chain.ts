import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import { AutoMovieGeometryViewChain } from "../../../geometry/surface/AutoMovieGeometryViewChain";
import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const controls0 = AutoMovieGeometryLoftSectionNativeOperations.controls0;
const declares = AutoMovieGeometryLoftSectionNativeOperations.declares;

/**
 * Build the numeric chain section of a view source.
 *
 * Refuses a source declaring no touch offset or split.
 */
export function chain(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<IAutoMovieViewChain.ISection, IAutoMovieGeometryError, null> {
  if (!declares(inputs))
    return refuseGeometry("surface", "the source declares no touch offset or split; it is a four-quarter section");
  const input: IAutoMovieResult<IAutoMovieViewChain.IInput, IAutoMovieGeometryError, null> =
    controls0(inputs);
  if (!input.success) return input;
  const prepared: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(
    input.value,
  );
  return prepared.fault === null
    ? { ...input, value: prepared }
    : refuseGeometry("surface", prepared.fault);
}
