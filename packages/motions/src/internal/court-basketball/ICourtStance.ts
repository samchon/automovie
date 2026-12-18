import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/** One crouched stance held over planted feet. */
export interface ICourtStance {
  /** Seconds to sink into it. */
  set: number;

  /** Seconds it is held. */
  hold: number;

  /** Seconds to rise again; the stance lasts to the end at 0. */
  relax: number;

  /** The hips' drop, a share of the stature. */
  depth: number;

  /** Degrees the trunk leans forward. */
  pitch: number;

  /** Where the palms stand. */
  hands: Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>;

  /** What the head follows; nothing when absent. */
  watch?: Pick<IAutoMovieMotionHumanLook.IAt, "target" | "track">;

  /** The action's family. */
  family: NonNullable<IAutoMovieMotionHumanBinding["family"]>;

  /** The actions that can take over. */
  interrupts: IAutoMovieMotionHumanBinding["interrupts"];

  /** The pace of the movement and the hold. */
  manner: IAutoMovieMotionManner | undefined;
}
