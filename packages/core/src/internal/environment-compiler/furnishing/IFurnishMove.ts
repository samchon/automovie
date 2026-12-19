import type { IAutoMovieEnvironmentRelationAt } from "@automovie/interface";

/** One piece of one group that an override stands elsewhere in the room. */
export interface IFurnishMove {
  /** The group's number, from 1. */
  readonly number: number;

  /** Id of the group's piece. */
  readonly piece: string;

  /** Where it stands, in the room's frame. */
  readonly relation: IAutoMovieEnvironmentRelationAt;

  /** Where the content states it, `overrides.<name>`. */
  readonly place: string;
}
