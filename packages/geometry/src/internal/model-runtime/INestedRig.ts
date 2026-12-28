import type {
  IAutoMovieModelProducts,
  IAutoMovieTransform,
} from "@automovie/interface";

/** What a nested model states for its rig, with its place in the model that holds it. */
export interface INestedRig {
  readonly stated: IAutoMovieModelProducts.IStatedRig;

  /** The new name of a member. One that nothing renames keeps its own. */
  readonly rename: (id: string, space: INestedRig.Space) => string;

  /** The root link of the nested model by its own name. */
  readonly root: string;

  /** That link at rest in the frame of the outer model. */
  readonly frame: IAutoMovieTransform;

  /** The joint of the outer model that carries it, or none where its root does. */
  readonly owner: string | undefined;
}
export namespace INestedRig {
  /**
   * What a name stands for, because a part or an end may have the name of something else.
   *
   * - `member`: a link, joint, share, channel, site or loose part, or the solid of a relation
   * - `part`: a part of the model
   * - `end`: an end
   * - `row`: a coupling, symmetry, habit or relation, which nothing else names
   */
  export type Space = "member" | "part" | "end" | "row";
}
