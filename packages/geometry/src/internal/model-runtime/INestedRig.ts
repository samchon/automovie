import type {
  IAutoMovieModelProducts,
  IAutoMovieTransform,
} from "@automovie/interface";

/** What a nested model states for its rig, with its place in the model that holds it. */
export interface INestedRig {
  readonly stated: IAutoMovieModelProducts.IStatedRig;

  /** The new name of a joint, site, solid or member of the rig. Any other name stays. */
  readonly names: ReadonlyMap<string, string>;

  /** The root link of the nested model by its own name. */
  readonly root: string;

  /** That link at rest in the frame of the outer model. */
  readonly frame: IAutoMovieTransform;

  /** The joint of the outer model that carries it, or none where its root does. */
  readonly owner: string | undefined;
}
