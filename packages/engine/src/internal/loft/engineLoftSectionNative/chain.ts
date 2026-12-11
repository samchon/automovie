import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type {
  IAutoMovieLoftViewRead,
  IAutoMovieViewChain,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineViewChain } from "../../../geometry/AutoMovieEngineViewChain";
import { declares } from "./declares";
import { valued } from "./valued";

/**
 * Build the numeric chain section of a view source.
 *
 * Refuses a source declaring no touch offset or split.
 */
export function chain(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieGeometryError.IResult<IAutoMovieViewChain.ISection> {
  if (!declares(inputs))
    return refuseGeometry("surface", "the source declares no touch offset or split; it is a four-quarter section");
  const input: IAutoMovieGeometryError.IResult<IAutoMovieViewChain.IFieldInput> =
    valued(inputs);
  if (!input.success) return { ...input, value: null };
  if (input.value === null)
    return refuseGeometry("surface", "The source has no native chain controls.");
  const prepared: IAutoMovieViewChain.ISection = AutoMovieEngineViewChain.of(
    AutoMovieEngineViewChain.primal(input.value),
  );
  return prepared.fault === null
    ? { ...input, value: prepared }
    : refuseGeometry("surface", prepared.fault);
}
