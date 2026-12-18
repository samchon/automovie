import type { IAutoMovieVector3 } from "@automovie/interface";

/** A link's origin and where it lies in the reference. */
export interface IInteractionMeshPoint {
  /** The member, by its index in the group. */
  readonly member: number;

  /** The link. */
  readonly link: string;

  /** The origin's place in the reference, metres. */
  readonly place: IAutoMovieVector3;
}
