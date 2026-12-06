import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";

export interface IPrepareHumanKeyedSupportGoal {
  contact: IHumanKeyedSupportContact;
  frame: IAutoMovieRigidTransform;
}
