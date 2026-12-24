import type { IAutoMovieTransition } from "../../cinematics/IAutoMovieTransition";
import type { IAutoMovieSequenceRenderGap } from "./IAutoMovieSequenceRenderGap";
import type { IAutoMovieSequenceRenderPlay } from "./IAutoMovieSequenceRenderPlay";

/** A sequence frame sample ready for a render host. */
export type IAutoMovieSequenceRenderFrame =
  | IAutoMovieSequenceRenderPlay
  | IAutoMovieSequenceRenderGap;

/** The outgoing shot blend of a transition frame. */
export namespace IAutoMovieSequenceRenderFrame {
  /** Output address shared by picture and filler. */
  export interface IFrame {
    /** Zero-based output frame index. */
    index: number;
    /** Global output sample time in seconds. */
    timeSeconds: number;
    /** Frame path that the capture host should write. */
    path: string;
  }

  /** One of several plays that a frame mixes. */
  export interface ILayer {
    /** Shot id. */
    shot: string;
    /** Shot-local time in seconds. */
    shotTimeSeconds: number;
    /**
     * Linear weight in the finished picture. Black takes what all leave.
     *
     * @minimum 0
     * @maximum 1
     */
    weight: number;
  }

  /** The outgoing shot's tail blended into a transition frame. */
  export interface IOutgoingBlend {
    /** Outgoing shot id. */
    shot: string;
    /** Outgoing shot-local time in seconds. */
    shotTimeSeconds: number;
    /**
     * Progress through the transition in `[0, 1)`; the incoming weight of a
     * `crossDissolve`.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    alpha: number;
    /**
     * The transition's kind; a `fade` dips through black, weighing its shots as
     * `IAutoMovieTransition` states.
     */
    kind: IAutoMovieTransition["kind"];
  }
}
