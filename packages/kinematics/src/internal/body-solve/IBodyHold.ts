import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyTerms } from "./IBodyTerms";

/** A place, and possibly an attitude, that a bone keeps in the world while the body gives way. */
export interface IBodyHold {
  readonly bone: AutoMovieHumanoidBone;
  /** The held point in the bone's frame. */
  readonly local: IAutoMovieVector3;
  /** How the held part is turned in the bone's frame. */
  readonly facing: IAutoMovieQuaternion;
  /** Where that point belongs in the world, null when only the attitude counts. */
  readonly target: IAutoMovieVector3 | null;
  /** The part's world attitude, null when it may turn about the point. */
  readonly attitude: IAutoMovieQuaternion | null;
  /** False for a place that the body comes as near to as its limits allow. */
  readonly exact: boolean;
  /** The limb that ends at this place, null for a contact in the middle of the body. */
  readonly limb: AutoMovieHumanLimb | null;
  /** The declared goal behind the hold, null for a contact without one. */
  readonly goal: Reader.ILimb | null;
  readonly terms: IBodyTerms;
}
