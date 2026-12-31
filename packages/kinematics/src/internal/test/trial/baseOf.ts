import * as testInputs from "@automovie/config/test-inputs";
import type {
  IAutoMovieStagingBase,
  IAutoMovieStagingInterval,
  IAutoMovieStagingKeys,
} from "@automovie/interface";

/** The movement of a body from which everything else departs as little as it can. */
export function baseOf(
  id: string,
  body: string,
  during: IAutoMovieStagingInterval,
  keys: readonly IAutoMovieStagingKeys.IKey[],
  rest: Partial<Pick<IAutoMovieStagingBase, "pace" | "root" | "ramp">> = {},
): IAutoMovieStagingBase {
  return testInputs.baseOf(id, body, during, keys, rest);
}
