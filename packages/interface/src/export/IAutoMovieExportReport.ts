import type { IAutoMovieExportOutcome } from "./IAutoMovieExportOutcome";
import type { IAutoMovieExportRequest } from "./IAutoMovieExportRequest";
import type { IAutoMovieExportResource } from "./IAutoMovieExportResource";
import type { IAutoMovieExportSource } from "./IAutoMovieExportSource";

/** Detached audit record. Host locations and source payloads stay private. */
export interface IAutoMovieExportReport {
  /** Requested subject, evaluation, revision, recipient and policy. */
  readonly request: IAutoMovieExportRequest;

  /** Active source camera selected during preparation, including the staged default. */
  readonly activeCamera?: string;

  /** Captured identity and clock, absent if the provider refused the lease. */
  readonly capture: Pick<
    IAutoMovieExportSource.IGeneration,
    "revision" | "basis" | "metersPerUnit" | "captureBytes" | "production"
  > | null;

  /** Required external identities ordered by UTF-16 code units of the ID. */
  readonly resources: readonly IAutoMovieExportResource[];

  /** Feature decisions known at this stage, including refused losses. */
  readonly outcomes: readonly IAutoMovieExportOutcome[];
}
