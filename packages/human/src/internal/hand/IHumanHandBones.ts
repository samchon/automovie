import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHandFrame } from "./IHumanHandFrame";

/** The joints of one hand. */
export namespace IHumanHandBones {
  /**
   * Actual joints and material frame: of creates the canonical left side, and
   * sided reflects the complete source for the right.
   */
  export interface IOutput {
    /** The actual generating material frame, carried with these same joints. */
    frame: IHumanHandFrame;

    /** Four fingers. */
    fingers: Record<Finger, IDigit>;

    /** The opposed thumb. */
    thumb: IDigit;

    /** Third MCP, the distal centre of the arm-owned palm. */
    knuckle: AutoMovieVector3Tuple;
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
