import type { IAutoMovieEntity, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IRailTrip } from "./IRailTrip";

/** One cable car following a guide point along its cable. */
export interface ICableCar<Link extends string> extends IRailTrip {
  /** The carriage and its authored suspension rig. */
  entity: IAutoMovieEntity<Link>;

  /** The entity's root in the cable frame, with +Z along the cable. */
  mount?: IAutoMovieRigidTransform;
}
