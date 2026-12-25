import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** What the contact and the corrections of a skin need: its mesh and the links that carry it at rest. */
export interface ILinkContactRequest {
  readonly mesh: IAutoMovieMesh;

  /** The links at rest, parents before children, as `linkBones` lists them. */
  readonly rest: readonly IAutoMovieResolvedBone[];
}
