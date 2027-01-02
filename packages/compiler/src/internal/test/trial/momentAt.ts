import * as testInputs from "@automovie/config";
import type { IAutoMovieStagingInstant } from "@automovie/interface";

/** A moment at a fixed second. */
export const momentAt: (id: string, second: number) => IAutoMovieStagingInstant = testInputs.momentAt;
