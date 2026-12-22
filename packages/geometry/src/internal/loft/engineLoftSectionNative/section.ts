import { AutoMovieGeometryResultOperations } from "../../../operations/AutoMovieGeometryResultOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { AutoMovieGeometryViewChain } from "../../../geometry/surface/AutoMovieGeometryViewChain";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Admit the numeric chain of field inputs. */
export function section(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<IAutoMovieViewChain.ISection, IAutoMovieGeometryError, null> {
  const chain: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(
    AutoMovieGeometryViewChain.primal(input),
  );
  return chain.fault === null
    ? { success: true, value: chain }
    : refuseGeometry("surface", `Native split-quarter chain: ${chain.fault}`);
}
