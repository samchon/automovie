import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanJumpAirborne } from "./IAutoMovieMotionHumanJumpAirborne";

/**
 * Authoring parameters for jump operations.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanJump {
  /** A high-hands vertical contest driven from both feet on the court. */
  export interface IVerticalContest {
    /**
     * Positive rise of the centre of mass above take-off, in metres.
     *
     * @exclusiveMinimum 0
     */
    apex: number;

    /** How the lowering and return are paced. Gravity fixes the flight clock. */
    manner?: IAutoMovieMotionManner;
  }

  /** Parameters. */
  export interface IParams {
    /**
     * The point to land on, world metres: its height is the landing surface's,
     * the floor's 0, a box's top or a step's.
     */
    to: IAutoMovieVector3;

    /**
     * The prop whose top is landed on, its subject id, so the feet bear on it;
     * the floor when absent.
     */
    on?: string;

    /**
     * Apex height of the flight above take-off, metres; positive; 0.06 hip
     * heights plus a tenth of the jump's length when absent, provisional.
     *
     * @exclusiveMinimum 0
     */
    apex?: number;

    /**
     * Turns the body makes in flight: somersaults about the axis across the
     * heading (`forward` or `backward`) or about the axis along it (`left` or
     * `right`, a side salto), and twists about the body's long axis, signed by
     * the right-hand rule about up. Give whole turns in all, so the feet land
     * first. No turn when absent.
     */
    rotation?: IAutoMovieMotionHumanJumpAirborne.IRotation;

    /**
     * How it is performed: the manner's tempo scales the push-off, the
     * absorption and the rise, never the flight, which gravity fixes; neutral
     * when absent.
     */
    manner?: IAutoMovieMotionManner;
  }
}
