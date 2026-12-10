import type {
  AutoMovieEngineMotionCrowd,
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTraffic,
} from "@automovie/engine";
import type { IAutoMovieMotionTrajectory, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieMotionRail } from "@automovie/motions";

type Flock = Omit<AutoMovieEngineMotionCrowd.IFlock, "goal" | "obstacles">;

/** A public group law and the subjects that play its plans in input order. */
export type IPlaygroundEntityGroupLaw = {
  [Name in keyof IInputs]: {
    name: Name;
    subjects: string[];
    params: IInputs[Name];
  };
}[keyof IInputs];

interface IInputs {
  "AutoMovieMotionFlock.plan": Flock & { goal?: IAutoMovieVector3 };
  "AutoMovieMotionFlock.birds": Omit<Flock, "start" | "end"> & { guide: AutoMovieEngineMotionFlight.IProps };
  "AutoMovieMotionFlock.school": Omit<Flock, "floor" | "ceiling"> & { bottom: number; surface: number };
  "AutoMovieMotionFlock.swarm": Omit<Flock, "orientation">;
  "AutoMovieMotionRail.train": {
    path: AutoMovieEngineMotionPath.IProps;
    run: AutoMovieMotionRail.ITrip["run"];
    cars: readonly { length: number; gap?: number }[];
  };
  "AutoMovieMotionTraffic.street": Omit<AutoMovieEngineMotionTraffic.IProps, "lanes" | "signals"> & {
    lanes: readonly (Omit<AutoMovieEngineMotionTraffic.ILane, "path"> & {
      trajectory: IAutoMovieMotionTrajectory.ITrajectory;
    })[];
  };
  "AutoMovieMotionVehicle.tow": { trajectory: IAutoMovieMotionTrajectory.ITrajectory };
}
