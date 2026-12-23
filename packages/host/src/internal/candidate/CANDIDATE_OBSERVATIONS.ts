import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { REVIEW_ACTIVITIES } from "../review/REVIEW_ACTIVITIES";

/** Every way of observing a candidate: those of a film, and reading a text. */
export const CANDIDATE_OBSERVATIONS: Readonly<
  Record<IAutoMovieHostCandidateRecord.ObservationMode, unknown>
> = { ...REVIEW_ACTIVITIES, reading: true };
