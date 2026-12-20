import type { IAutoMovieTransition } from "../../cinematics/IAutoMovieTransition";

/** A sequence frame sample ready for a render host. */
export type IAutoMovieSequenceRenderFrame =
  | IAutoMovieSequenceRenderFrame.IPlay
  | IAutoMovieSequenceRenderFrame.IGap;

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

  /** A single play or the incoming play of an overlap. */
  export interface IPlay extends IFrame {
    /** Incoming throughout an overlap, even while the outgoing beat is live. */
    shot: string;
    /** Shot-local seconds of this play. */
    shotTimeSeconds: number;
    /** Outgoing tail during an overlap. */
    blend: IAutoMovieSequenceRenderFrame.IOutgoingBlend | null;
  }

  /** A gap occupies an output frame without a shot clock. */
  export interface IGap extends IFrame {
    shot: null;
    shotTimeSeconds: null;
    blend: null;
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
