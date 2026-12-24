import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IWearSeat {
  readonly carrier: string;
  readonly bone: AutoMovieHumanoidBone;
  readonly frame: Frame;
  readonly landing: Frame;
  readonly destination: Frame;
  at(instant: Reader.IInstant, owner: Reader.ISubject): Frame | undefined;
}
