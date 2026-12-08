import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanGripContact } from "./IHumanGripContact";

/** A fixed or sampled grip contact with its prop-local position and rotation. */
export interface IHumanPreparedGripContact<Live extends unknown[]> {
  fixed?: IHumanGripContact;
  read: (hand: IAutoMovieRigidTransform, ...live: Live) => IHumanGripContact;
}
