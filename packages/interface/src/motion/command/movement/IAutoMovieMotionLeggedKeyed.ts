import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionMovementLeggedAct } from "./IAutoMovieMotionMovementLeggedAct";

/** Keyed postures with optional link oscillation over a named phase. */
export interface IAutoMovieMotionLeggedKeyed {
  readonly type: "keyed";
  /** Increasing fractions of the hold. */
  readonly keys: readonly IAutoMovieMotionMovementLeggedAct.IKey[];
  /** Optional preparation halfway through the entry. */
  readonly gather?: IAutoMovieMotionMovementLeggedAct.IPose;
  /** Effector targets still held on return to standing. */
  readonly end?: Pick<IAutoMovieMotionMovementLeggedAct.IPose, "reaches">;
  readonly shakes?: readonly IAutoMovieMotionLeggedKeyed.IShake[];
}

export namespace IAutoMovieMotionLeggedKeyed {
  /** A shake follows the selected interval when the movement is retimed. */
  export interface IShake
    extends Omit<IAutoMovieMotionLegged.IPoseShake, "start" | "end"> {
    readonly window: "hold" | "act";
  }
}
