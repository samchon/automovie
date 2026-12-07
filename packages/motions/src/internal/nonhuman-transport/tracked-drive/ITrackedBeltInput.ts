import type {
  IAutoMovieMotionConveyor,
  IAutoMovieVehicleTracked,
} from "@automovie/interface";

import type { ITrackedLink } from "./ITrackedLink";

/** A belt to prepare on its prepared conveyor. */
export interface ITrackedBeltInput<Link extends string> {
  /** The authored belt: its closed path and its shoes in path order. */
  belt: IAutoMovieVehicleTracked.IBelt<Link>;

  /** The belt's authored field, for refusals. */
  field: string;

  /** The conveyor prepared on the belt's path, its travel the belt's displacement. */
  conveyor: IAutoMovieMotionConveyor.IPrepared;

  /** The rig's links by name. */
  links: ReadonlyMap<Link, ITrackedLink<Link>>;

  /** The links already driven, extended by every shoe's three joints. */
  driven: Set<Link>;
}
