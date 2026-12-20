import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IContactAim } from "./IContactAim";
import type { IContactSite } from "./IContactSite";

/** A corrected limb at one second, in a contact or returning from one. */
export interface IContactStep {
  /** Where the foot or hand goes, in the world. */
  effector: IAutoMovieRigidTransform;

  /** The contact in force, or null during the return to the clip. */
  contact: { site: IContactSite; aim: IContactAim } | null;
}
