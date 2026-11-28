import type { IAutoMovieSemanticMask } from "../render/IAutoMovieSemanticMask";
import type { IAutoMovieProductionAudioProbe } from "./IAutoMovieProductionAudioProbe";
import type { IAutoMovieProductionPngPicture } from "./IAutoMovieProductionPngPicture";
import type { IAutoMovieProductionSoundEvidence } from "./IAutoMovieProductionSoundEvidence";
import type { IAutoMovieProductionVideoProbe } from "./IAutoMovieProductionVideoProbe";
import type { IAutoMovieProductionWebVttCue } from "./IAutoMovieProductionWebVttCue";

/** Parser-derived metadata for one renderer-owned output file. */
export type IAutoMovieProductionMediaProbe =
  | IAutoMovieProductionMediaProbe.IPng
  | IAutoMovieProductionVideoProbe
  | IAutoMovieProductionAudioProbe
  | IAutoMovieProductionMediaProbe.IFeature
  | IAutoMovieProductionMediaProbe.IWebvtt
  | IAutoMovieProductionMediaProbe.ISoundEvidence
  | IAutoMovieProductionMediaProbe.ISemanticMask;

/** Named shapes of `IAutoMovieProductionMediaProbe`. */
export namespace IAutoMovieProductionMediaProbe {
  /** The `kind: "png"` variant of `IAutoMovieProductionMediaProbe`. */
  export interface IPng {
    /** Decoded PNG raster. */
    kind: "png";

    /** Actual pixel width. */
    width: number;

    /** Actual pixel height. */
    height: number;

    /** Complete decoded picture identity. */
    picture: IAutoMovieProductionPngPicture;
  }

  /** The `kind: "feature"` variant of `IAutoMovieProductionMediaProbe`. */
  export interface IFeature {
    /** Parsed feature delivery with both picture and sound tracks. */
    kind: "feature";

    /** Final video track facts. */
    video: IAutoMovieProductionVideoProbe;

    /** Final audio track facts. */
    audio: IAutoMovieProductionAudioProbe;
  }

  /** The `kind: "webvtt"` variant of `IAutoMovieProductionMediaProbe`. */
  export interface IWebvtt {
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

  /** The `kind: "sound-evidence"` variant of `IAutoMovieProductionMediaProbe`. */
  export interface ISoundEvidence {
    /** Parsed deterministic sound evidence JSON. */
    kind: "sound-evidence";

    /**
     * Complete evidence bound to the current plan, PCM analysis, and audio
     * bytes.
     */
    evidence: IAutoMovieProductionSoundEvidence;
  }

  /** The `kind: "semantic-mask"` variant of `IAutoMovieProductionMediaProbe`. */
  export interface ISemanticMask {
    /** Parsed and self-verifying semantic-mask sidecar JSON. */
    kind: "semantic-mask";

    /** Complete canonical palette reopened from resident bytes. */
    mask: IAutoMovieSemanticMask;
  }
}
