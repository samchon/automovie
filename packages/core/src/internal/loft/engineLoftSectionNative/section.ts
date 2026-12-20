import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { AutoMovieCoreViewChain } from "../../../geometry/surface/AutoMovieCoreViewChain";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Admit the numeric chain of field inputs. */
export function section(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<IAutoMovieViewChain.ISection, IAutoMovieGeometryError, null> {
  const chain: IAutoMovieViewChain.ISection = AutoMovieCoreViewChain.of(
    AutoMovieCoreViewChain.primal(input),
  );
  return chain.fault === null
    ? { success: true, value: chain }
    : refuseGeometry("surface", `Native split-quarter chain: ${chain.fault}`);
}
