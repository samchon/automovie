import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyTerms } from "./IBodyTerms";

/**
 * A part of a body that a law wants at a place, on whichever bone it lies: an
 * elbow on a chest, a forehead on a ball, a seat on a saddle, a face towards a
 * point.
 *
 * Hands and feet keep their limb goals. A pin is for everything that no limb
 * ends at.
 */
export interface IBodyPin {
  readonly performer: string;
  readonly action: string;
  readonly bone: AutoMovieHumanoidBone;
  /** The part's frame in the bone. */
  readonly local: IAutoMovieRigidTransform;
  /** Film seconds. */
  readonly start: number;
  readonly end: number;
  /** Where the part belongs at an instant, null while it is free. */
  at(instant: Reader.IInstant): IBodyPin.IPlace | null;
}

/** Companion types of {@link IBodyPin}. */
export namespace IBodyPin {
  export interface IPlace {
    /** The world place, null when only the attitude counts. */
    readonly position: IAutoMovieVector3 | null;
    /** The world attitude, null when the part may turn about its point. */
    readonly rotation: IAutoMovieQuaternion | null;
    /** `exact` for a contact, `along` for a place that the body passes as near as its limits allow. */
    readonly reach: "exact" | "along";
    readonly terms: IBodyTerms | null;
  }
}
