import type { IAutoMovieEnvironmentRoomFace } from "@automovie/interface";

/** A face of a room as the layout holds it, before anything in its openings is measured. */
export interface IRoomFace extends Omit<
  IAutoMovieEnvironmentRoomFace,
  "openings"
> {
  readonly openings: readonly Omit<IAutoMovieEnvironmentRoomFace.IOpening, "fill">[];
}
