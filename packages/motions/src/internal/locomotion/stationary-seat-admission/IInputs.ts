import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandFoot } from "../../foot-support/IHumanStandFoot";

/**
 * The fixed inputs of a stationary seated arm admission: clock, lowering and supports.
 */
export interface IInputs {
  palmRoot: IAutoMovieVector3;
  clock: {
    descent: number;
    contact: number;
    duration: number;
    stretches: boolean;
    tempo: number | undefined;
  };
  lowering: {
    start: IAutoMovieVector3;
    goal: IAutoMovieVector3;
    stance: Record<AutoMovieHumanSide, IHumanStandFoot>;
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;
    crossing: IAutoMovieVector3;
    crossed: boolean;
    yaw: number;
    turn: number;
    peak: number;
    final: { pitch: number; joints: IAutoMovieMotionHumanPosture["joints"] };
  };
  supports: readonly Extract<
    IAutoMovieMotionHumanContactWindow.ISupport,
    { kind: "ground" }
  >[];
  armrests: {
    yaw: number;
    left: IAutoMovieVector3 | undefined;
    right: IAutoMovieVector3 | undefined;
  };
  pose: IAutoMoviePose;
  palm: Omit<IAutoMovieMotionHumanPosture, "root" | "limbs">;
}
