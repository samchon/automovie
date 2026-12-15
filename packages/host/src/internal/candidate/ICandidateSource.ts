import type { ICandidateFileSource } from "./ICandidateFileSource";
import type { ICandidateReportSource } from "./ICandidateReportSource";

/** The presented bytes of a render or of any other file. */
export type ICandidateSource = ICandidateReportSource | ICandidateFileSource;
