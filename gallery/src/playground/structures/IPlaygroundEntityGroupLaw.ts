import type {
  AutoMovieCoreMotionCrowd,
  AutoMovieCoreMotionFlight,
  AutoMovieCoreMotionPath,
  AutoMovieCoreMotionTraffic,
} from "@automovie/core";
import type { IAutoMovieMotionTrajectory, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieMotionRail } from "@automovie/motions";

type Flock = Omit<AutoMovieCoreMotionCrowd.IFlock, "goal" | "obstacles">;

/** A public group law and the subjects that play its plans in input order. */
export type IPlaygroundEntityGroupLaw = {
  [Name in keyof IInputs]: IGroupLaw<Name>;
}[keyof IInputs];

interface IInputs {
  "AutoMovieMotionAnimalDraft.prepare": ITowTrajectory;
  "AutoMovieMotionFlock.plan": Flock & IFlockGoal;
  "AutoMovieMotionFlock.birds": Omit<Flock, "start" | "end"> & IBirdFlockGuide;
  "AutoMovieMotionFlock.school": Omit<Flock, "floor" | "ceiling"> & IFishSchoolWaterline;
  "AutoMovieMotionFlock.swarm": Omit<Flock, "orientation">;
  "AutoMovieMotionRail.train": ITrain;
  "AutoMovieMotionTraffic.street": Omit<AutoMovieCoreMotionTraffic.IProps, "lanes" | "signals"> & ITrafficLanes;
  "AutoMovieMotionVehicle.tow": ITowTrajectory;
}

interface IGroupLaw<Name extends keyof IInputs> {
  name: Name;
  subjects: string[];
  params: IInputs[Name];
}

interface IFlockGoal {
  goal?: IAutoMovieVector3;
}

interface IBirdFlockGuide {
  guide: AutoMovieCoreMotionFlight.IProps;
}

interface IFishSchoolWaterline {
  bottom: number;
  surface: number;
}

interface ITrainCar {
  length: number;
  gap?: number;
}

interface ITrain {
  path: AutoMovieCoreMotionPath.IProps;
  run: AutoMovieMotionRail.ITrip["run"];
  cars: readonly ITrainCar[];
}

interface ITrafficLane {
  trajectory: IAutoMovieMotionTrajectory.ITrajectory;
}

interface ITrafficLanes {
  lanes: readonly (Omit<AutoMovieCoreMotionTraffic.ILane, "path"> & ITrafficLane)[];
}

interface ITowTrajectory {
  trajectory: IAutoMovieMotionTrajectory.ITrajectory;
}
