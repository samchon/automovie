import type {
  IAutoMovieMotionFacialMixPolicy,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ILayerSpan } from "../human-layers/ILayerSpan";
import type { ILedGaze } from "../human-layers/ILedGaze";
import type { ISpokenLine } from "../human-speech/ISpokenLine";

/**
 * What one performer's actions, layers and lines show on the face. No body law
 * reads it.
 */
export interface IFaceSource {
  readonly performer: string;
  readonly seed?: string | number;
  readonly mix?: IAutoMovieMotionFacialMixPolicy;
  readonly expressions: readonly IFaceSource.IExpression[];
  readonly eyes: readonly IFaceSource.IEyes[];

  /** The performer's lines in time order. */
  readonly speech: readonly ISpokenLine[];

  /** What the lines add to the brows and the blinks, a window each. */
  readonly cadences: readonly IFaceSource.ICadence[];

  /** The spans over which the performer's gaze is led, whose shifts may bring a blink. */
  readonly led: readonly ILedGaze[];
}

export namespace IFaceSource {
  export interface IExpression {
    readonly row: Reader.IAction;

    /** The part's place among the parts of its action. */
    readonly index: number;
    readonly part: Extract<IHumanAction.Part, { type: "expression" }>;
  }

  /** The blinks one layer asks for over its window. */
  export interface IEyes {
    /** The layer's place among the performer's layers. */
    readonly index: number;
    readonly start: number;
    readonly end: number;

    /** Spontaneous blinks a minute. */
    readonly rate?: number;

    /** Whether a shift of gaze may bring a blink. */
    readonly coupled: boolean;
  }

  /** How one layer lets the lines lead the face over its window. */
  export interface ICadence extends Pick<ILayerSpan, "start" | "end" | "fade"> {
    /** The weight of the raised brows at the strongest accent. */
    readonly brow: number;

    /** The share of the spontaneous blinks that wait for a pause. */
    readonly waiting: number;
  }
}
