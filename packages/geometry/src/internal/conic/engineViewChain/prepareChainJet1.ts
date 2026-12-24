import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { IPreparedChainJet1 } from "./IPreparedChainJet1";
import { compileChainField } from "./compileChainField";

/**
 * Prepare packed station-only first-order (`D1`) arc jets for one chain
 * station alongside the primal arc coefficients, or return the
 * chain's geometry fault.
 */
export function prepareChainJet1(
  input: IChainFieldInput1,
): IAutoMovieResult<IPreparedChainJet1, IAutoMovieGeometryError, null> {
  const compiledResult: IAutoMovieResult<
    ICompiledChainSection,
    IAutoMovieGeometryError,
    null
  > = compileChainField(input, 1);
  if (!compiledResult.success) return compiledResult;
  const compiled: ICompiledChainSection = compiledResult.value;
  return {
    success: true,
    value: {
      compiled,
      derivativeOffset: compiled.count * 8,
    },
  };
}

type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;
