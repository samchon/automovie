import type { IAutoMovieGeometryPath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionCycle,
  IAutoMovieMotionProfile,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionMovementLeggedAct,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementLeggedSpans,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionTrajectory,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJerkProfile } from "../path-timing/IJerkProfile";
import type { prepareOrbit } from "../orbit/prepareOrbit";
import type { prepareStates } from "../orbit/prepareStates";
import type { prepareFlight } from "./prepareFlight";
import type { prepareHop } from "./prepareHop";
import type { prepareJet } from "./prepareJet";
import type { prepareSail } from "./prepareSail";
import type { prepareWings } from "./prepareWings";
import type { prepareLeggedTarget } from "./prepareLeggedTarget";
import type { IRoute } from "./IRoute";
import type { IStrideClock } from "./IStrideClock";

export interface IEntityClock {
  readonly source: Context.IData<IAutoMovieMotionMovementEntity | IAutoMovieMotionMovementVehicle |
    IAutoMovieMotionMovementLegged | IAutoMovieMotionMovementLeggedAct |
    IAutoMovieMotionMovementLeggedPose | IAutoMovieMotionMovementLeggedSpans>;
  readonly posture?: Pick<IAutoMovieMotionMovementLeggedPose, "keys" | "shakes">;
  readonly flight?: NonNullable<ReturnType<typeof prepareFlight>>;
  readonly hop?: NonNullable<ReturnType<typeof prepareHop>>;
  readonly tip?: string;
  readonly orbit?: NonNullable<ReturnType<typeof prepareOrbit>>;
  readonly banked?: IAutoMovieMotionTrajectory.IPlan;
  readonly states?: NonNullable<ReturnType<typeof prepareStates>>;
  readonly jet?: prepareJet.IPlan;
  readonly sail?: prepareSail.IPlan;
  readonly wings?: NonNullable<ReturnType<typeof prepareWings>>;
  readonly route?: IRoute;
  readonly stride?: IStrideClock;
  readonly start: number;
  readonly end: number;
  readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
  readonly channels: readonly IEntityClock.IChannel[];
  readonly cycles?: readonly IAutoMovieMotionCycle.IPlanned[];
  readonly path?: IEntityClock.IMove;
  readonly trail?: ReadonlyMap<string, { from: number; to: number }>;
}

export namespace IEntityClock {
  export interface IInputs {
    readonly readPerformance?: Parameters<typeof prepareLeggedTarget>[1];
    readonly trajectory?: IAutoMovieMotionTrajectory.IPlan;
    readonly track?: IAutoMovieGeometryPath;
    readonly offset?: number;
    readonly gear?: IAutoMovieModelProducts["runningGear"];
    readonly dimensions?: IAutoMovieModelProducts["dimensions"];
  }
  export interface IChannel {
    readonly link: string;
    readonly initial: number;
    readonly moves: readonly IMove[];
    readonly axis?: IAutoMovieVector3;
    readonly roll?: IRoll;
  }
  export interface IRoll {
    readonly along: string;
    readonly start: number;
    readonly initial: number;
    readonly scale: number;
  }
  export interface IMove {
    readonly start: number;
    readonly end: number;
    readonly from: number;
    readonly to: number;
    readonly shape:
      | { type: "linear" | "minimum-jerk" }
      | { type: "rate"; initial: number; final: number }
      | { type: "jerk-limited"; profile: IJerkProfile }
      | { type: "trapezoid"; ramp: number; peak: number }
      | { type: "braked" }
      | { type: "harmonic" }
      | { type: "released"; drive: IMove; release: number; value: number; rate: number }
      | { type: "lever"; at: (seconds: number) => IAutoMovieMotionProfile.IState }
      | { type: "damped"; frequency: number };
  }
}
