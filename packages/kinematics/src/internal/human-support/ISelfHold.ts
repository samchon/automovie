import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A hand or a foot that rests on the body it belongs to. */
export interface ISelfHold {
  limb: AutoMovieHumanLimb;
  start: number;
  end: number;

  /** The bone that it rests on, and the touched place in that bone, +Y out of the skin. */
  on: AutoMovieHumanoidBone;
  place: IAutoMovieRigidTransform;

  /** The point that touches, in the hand's or the foot's bone, +Y out of the skin. */
  socket: IAutoMovieRigidTransform;

  /** What the declaration gives of the attitude: all of it, the two skins facing each other, or nothing. */
  faces: "place" | "normal" | "none";

  /** Whether the hand lies flat with its fingers straight. */
  flat: boolean;

  /** The contact it makes. `null` for a pose without one. */
  contact: Reader.IContact | null;
}
