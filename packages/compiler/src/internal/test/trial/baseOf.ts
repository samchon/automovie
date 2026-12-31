import * as testInputs from "@automovie/config/test-inputs";
import type {
  IAutoMovieStagingBase,
  IAutoMovieStagingInterval,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

/** The movement of a body from which everything else departs as little as it can. */
export const baseOf: (
  id: string,
  body: string,
  during: IAutoMovieStagingInterval,
  keys: readonly IAutoMovieStagingKeys.IKey[],
  rest?: Partial<Pick<IAutoMovieStagingBase, "pace" | "root" | "ramp">>,
) => IAutoMovieStagingBase = testInputs.baseOf;
