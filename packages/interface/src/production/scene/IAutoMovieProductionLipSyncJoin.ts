import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";

/**
 * Binding and emission-timing metadata for supplied dialogue visemes.
 *
 * Composition names the intended mouth layer over authored expression at
 * emission time. The join helper returns metadata and ranges; it neither
 * verifies actor existence nor applies expression. Audio propagation delay is
 * separate from this emission clock.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export type IAutoMovieProductionLipSyncJoin = IAutoMovieResult<
  IAutoMovieProductionLipSyncJoin.IAvailable,
  IAutoMovieConstraintError,
  IAutoMovieProductionLipSyncJoin.IUnavailable
>;

/** The speaker binding and retained reason when it cannot be made. */
export namespace IAutoMovieProductionLipSyncJoin {
  /** A unique binding for the lip-sync timeline. */
  export interface IAvailable {
    /** Binding and timing are available. */
    type: "available";
    /** Actor id resolved from the authored speaker. */
    actor: string;
    /** Mouth movement follows visual emission. */
    timing: "emission";
    /** Preserve authored emotion outside the mouth target. */
    composition: "mouth-layer-over-authored-expression";
  }

  /** A line whose speaker did not resolve uniquely. */
  export interface IUnavailable {
    /** The lip-sync join could not run. */
    type: "not-run";
    /** The exact missing or ambiguous join fact. */
    reason: "speaker-not-declared" | "speaker-actor-not-found" | "speaker-actor-ambiguous";
  }
}
