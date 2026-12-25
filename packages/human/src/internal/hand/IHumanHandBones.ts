import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The joints of one hand. */
export namespace IHumanHandBones {
  /** The left hand's joints, or the right's by their reflection. */
  export interface IOutput {
    /** Four fingers. */
    fingers: Record<Finger, IDigit>;

    /** The opposed thumb. */
    thumb: IDigit;
  }

  /** Anatomical name used by the skeleton. */
  export type Finger = "Index" | "Middle" | "Ring" | "Little";

  /**
   * One digit's actual generating joint centres and terminal soft-tissue point,
   * mm.
   */
  export interface IDigit {
    /** MCP, PIP, DIP and tip for a finger; CMC, MCP, IP and tip for the thumb. */
    centres: AutoMovieVector3Tuple[];
  }
}
