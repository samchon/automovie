import { momentAt as shared } from "@automovie/config/test-inputs";
import type { IAutoMovieStagingInstant } from "@automovie/interface";

/** A moment at a fixed second. */
export const momentAt: (id: string, second: number) => IAutoMovieStagingInstant = shared;
