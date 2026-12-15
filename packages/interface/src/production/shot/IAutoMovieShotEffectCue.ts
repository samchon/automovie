/**
 * One source-authored bounded activation of an existing world effect zone on
 * the shot-local clock.
 */
export interface IAutoMovieShotEffectCue {
  /** Stable cue id, unique inside one shot. */
  id: string;

  /** Existing world effect-zone id. */
  zone: string;

  /** Inclusive shot-local start in seconds. */
  start: number;

  /** Exclusive shot-local end in seconds. */
  end: number;

  /** Bounded intensity envelope. */
  intensity: IAutoMovieShotEffectCue.IIntensity;

  /** Optional authoritative shot event that must realize inside this cue. */
  event?: string;
}

/** Named shapes of `IAutoMovieShotEffectCue`. */
export namespace IAutoMovieShotEffectCue {
  /** The `intensity` of `IAutoMovieShotEffectCue`. */
  export interface IIntensity {
    /** Intensity at cue start. */
    from: number;

    /** Intensity at cue end. */
    to: number;
  }
}
