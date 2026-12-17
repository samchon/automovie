import type { IAutoMovieSubjectDescription } from "../subject/IAutoMovieSubjectDescription";
import type { IAutoMovieFormationSubjectReviewDescription } from "./IAutoMovieFormationSubjectReviewDescription";

/** Compiled description accepted by the subject-review unit. */
export type IAutoMovieSubjectReviewDescription =
  | IAutoMovieSubjectDescription
  | IAutoMovieFormationSubjectReviewDescription;
