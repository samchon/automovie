import type { IAutoMovieAdmissionError } from "./IAutoMovieAdmissionError";

/**
 * A neutral Human input failed admission.
 *
 * Kept while `@automovie/human` migrates to `IAutoMovieAdmissionError<"human">`.
 */
export type IAutoMovieHumanError = IAutoMovieAdmissionError<"human">;
