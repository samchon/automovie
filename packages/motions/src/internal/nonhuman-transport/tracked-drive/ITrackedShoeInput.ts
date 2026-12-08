import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITrackedLink } from "./ITrackedLink";

/**
 * A track shoe to prepare. An articulated rig expresses the shoe's planar
 * transform with the two slides before its hinge.
 */
export interface ITrackedShoeInput<Link extends string> {
  /** The shoe's hinge link. */
  shoe: Link;

  /** The shoe's authored field, for refusals. */
  field: string;

  /** The belt's closed path in the chassis frame. */
  path: readonly IAutoMovieVector3[];

  /** The shoe's frame at its station with the belt at rest. */
  origin: IAutoMovieTransform;

  /** The rig's links by name. */
  links: ReadonlyMap<Link, ITrackedLink<Link>>;

  /** The links already driven, extended by the shoe's three joints. */
  driven: Set<Link>;
}
