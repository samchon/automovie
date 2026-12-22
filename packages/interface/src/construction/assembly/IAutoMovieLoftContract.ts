import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";

/**
 * Construction diagnostics. The producer of a diagnostic owns any rollback or
 * fallback.
 */
export namespace IAutoMovieLoftContract {
  /**
   * A construction premise a producer could not establish. The producer names
   * the piece, construction level, condition and detail, and owns any recovery
   * or refusal.
   */
  export interface IDiagnostic {
    /** Identifier of the construction piece or operation that reports it. */
    producer: string;

    /** Producer's construction-level ordinal. */
    level: number;

    /**
     * Producer-defined name of the rejected premise, such as stations, outline
     * or solid surface.
     */
    contract: string;

    /**
     * The failure in the producer's terms, with the offending station or value
     * when available.
     */
    detail: string;

    /** Findings retained from the operation that rejected this premise. */
    findings?: readonly IAutoMovieGeometryError[];
  }
}
