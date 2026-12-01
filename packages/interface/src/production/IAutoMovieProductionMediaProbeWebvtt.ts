import type { IAutoMovieProductionWebVttCue } from "./IAutoMovieProductionWebVttCue";

/** The `kind: "webvtt"` variant of `IAutoMovieProductionMediaProbe`. */
export interface IAutoMovieProductionMediaProbeWebvtt {
  /** Parsed WebVTT text. */
  kind: "webvtt";

  /** Number of syntactically valid, non-empty cue timing lines. */
  cueCount: number;

  /** Earliest parsed cue start in seconds. */
  firstCueSeconds: number;

  /** Latest parsed cue end in seconds. */
  lastCueSeconds: number;

  /** Canonical cue sequence in delivery order. */
  cues: IAutoMovieProductionWebVttCue[];

  /** Strict UTF-8 canonical WebVTT presentation. */
  text: string;
}
