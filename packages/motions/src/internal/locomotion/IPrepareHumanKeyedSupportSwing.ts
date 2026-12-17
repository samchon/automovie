import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";

/** A part's passage over the floor from one support to the next. */
export interface IPrepareHumanKeyedSupportSwing {
  /** The contact it lands on. */
  contact: IHumanKeyedSupportContact;

  /** The second it leaves its support. */
  start: number;

  /** The second half-way, at which the body is fitted with the part raised. */
  time: number;

  /** The swinging foot, which rides one path; absent for another part. */
  side?: AutoMovieHumanSide;

  /** Where a part other than a foot passes half-way; absent for a foot. */
  frame?: IAutoMovieRigidTransform;
}
