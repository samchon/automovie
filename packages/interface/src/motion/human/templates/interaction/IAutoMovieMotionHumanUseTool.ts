import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanToolWork } from "./IAutoMovieMotionHumanToolWork";

/**
 * Working with a one-handed tool held in the hand, in cycles over a work point
 * from the performer's current support.
 *
 * Take the tool up first. Its `face` site is the working point, and its line
 * runs from its `grip` site to its `face`. The tool stays held after the work.
 * Events: `ready`, `contact<n>` in each cycle and `recover`.
 *
 * Use `IAutoMovieMotionHumanLongTool` for work with a long tool in two hands.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanUseTool {
  /** Parameters. */
  export interface IParams {
    /** The work: hammering, sawing, stirring or driving a screw. */
    tool: IAutoMovieMotionHumanToolWork.Kind;

    /** The held tool's prop subject, with a `grip` and a `face` site. */
    prop: string;

    /**
     * The work point: a nail, a cut line's middle, a screw; for a stir, the
     * vessel's `inside` (`{ kind: "prop", subject, point: "inside" }`), whose
     * `rim` bounds the circle. A named prop surface or point with an authored
     * normal directs the driver into that surface and turns the hammer or saw
     * to meet it.
     */
    on: IAutoMovieMotionTarget;

    /** The working hand; the hand that holds `prop` when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * How many cycles, a whole number of at least 1; 4 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** Held tool metadata exposed on the motion segment. */
  export interface IOffer {
    /** The family. */
    family: "useTool";

    /** Tool metadata for checking contact at the work point. */
    tool: IPlanTool;
  }

  /** The tool object of {@link IOffer}. */
  export interface IPlanTool {
    /** The working point from the grip socket, in the hand's frame, metres. */
    offset: IAutoMovieVector3;

    /** The work point, world metres. */
    on: IAutoMovieVector3;

    /** The work. */
    kind: IAutoMovieMotionHumanToolWork.Kind;
  }
}
