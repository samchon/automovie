import type { IAutoMovieCompilerReference } from "../../compiler";
import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanThreadGlove } from "./IAutoMovieMotionHumanThreadGlove";
import type { IAutoMovieMotionHumanThreadRim } from "./IAutoMovieMotionHumanThreadRim";
import type { IAutoMovieMotionHumanThreadSock } from "./IAutoMovieMotionHumanThreadSock";
import type { IAutoMovieMotionHumanThreadTrouser } from "./IAutoMovieMotionHumanThreadTrouser";

/**
 * Pass a body part through a garment opening.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachThread<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "reachThread";

  /** Live arguments on the shared action clock. */
  readonly props: IAutoMovieMotionHumanPartReachThread.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartReachThread {
  export interface IProps<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanReach.IThread<Instant>, "phases" | "material"> {
    /** Read the holder's garment and opening. Refuse cycles or missing coverage. */
    readonly material?: IAutoMovieMotionHumanPartReachThread.ISource<Instant> & (
      | IAutoMovieMotionHumanThreadRim
      | IAutoMovieMotionHumanThreadTrouser<Instant>
      | IAutoMovieMotionHumanThreadGlove
      | IAutoMovieMotionHumanThreadSock
    );
  }

  export interface ISource<Instant extends string> {
    readonly performance: IAutoMovieCompilerReference<"performance">;
    readonly ready: Instant;
    /** The holder supplies the particle trajectories. */
    readonly particles?: never;
  }
}
