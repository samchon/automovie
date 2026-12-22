import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A hand or a foot that rests on the body it belongs to. */
export interface ISelfHold {
  limb: AutoMovieHumanLimb;
  start: number;
  end: number;

  /** The bone that it rests on, and the hand's or the foot's bone frame in it. */
  on: AutoMovieHumanoidBone;
  place: IAutoMovieRigidTransform;

  /** Whether the declaration gives its attitude. */
  turned: boolean;

  /** The point that touches and the normal there, in the hand's or the foot's bone. */
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;

  /** The contact it makes. `null` for a pose without one. */
  contact: Reader.IContact | null;
}
