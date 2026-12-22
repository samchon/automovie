import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { prepareStanceShin } from "../human-stance/prepareStanceShin";
import type { IBearing } from "./IBearing";

/** A seat, a back, a chest or a knee that bears and so leads the root. */
export interface ITrunkHold {
  item: IBearing;

  /** The measured surface of a shin that lies on the floor. */
  shin: NonNullable<ReturnType<typeof prepareStanceShin>> | null;

  /** The frame of the touching part in the root's frame. */
  read: (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;

  /** Where the touching part is in the world while it bears. */
  place: (second: number, left: boolean) => IAutoMovieVector3;

  /** The world frame of the contact as it lands, +Y out of the support. */
  face: IAutoMovieRigidTransform;
}
