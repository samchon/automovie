import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanLongTool } from "./IAutoMovieMotionHumanLongTool";
import type { IAutoMovieMotionHumanUseTool } from "./IAutoMovieMotionHumanUseTool";

/**
 * Contracts of repeated work with a held tool (`AutoMovieMotionHumanTool`).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTool {
  /** Cycles of a one-handed tool over a work point. */
  export interface ICycles extends Omit<
    IAutoMovieMotionHumanUseTool.IParams,
    "hand" | "on"
  > {
    /** The hand that holds the tool. */
    side: AutoMovieHumanSide;

    /**
     * The work. A site is met square to its normal. A world frame is a bare
     * point the performer faces. A stir names the vessel's `inside` site, and
     * the vessel's `rim` site bounds the circle.
     */
    on: IAutoMovieMotionFrameTarget;
  }

  /** Strokes of a long tool guided by both hands. */
  export interface ITwoHanded extends Omit<
    IAutoMovieMotionHumanLongTool.IParams,
    "hand"
  > {
    /** The trailing hand, which holds the tool near the shaft's end. */
    side: AutoMovieHumanSide;
  }
}
