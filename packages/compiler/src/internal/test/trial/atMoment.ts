import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieInstantNamed } from "@automovie/interface";

/** A declared moment, or some seconds after it. */
export const atMoment: (id: string, offset?: number) => IAutoMovieInstantNamed = testInputs.atMoment;
