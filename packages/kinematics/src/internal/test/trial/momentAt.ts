import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieStagingInstant } from "@automovie/interface";

/** A moment at a fixed second. */
export function momentAt(id: string, second: number): IAutoMovieStagingInstant {
  return testInputs.momentAt(id, second);
}
