import type {
  IAutoMovieSkinRig,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Scoped skin rig contributed by a nested assembly together with its placement in the outer model. */
export interface INestedSkinRig {
  /** Child skin rig whose link, joint, channel and auxiliary ids are scoped for the outer model. */
  readonly rig: IAutoMovieSkinRig;

  /** Scoped id of the child rig's unique root link. */
  readonly rootLink: string;

  /** Outer rig link carrying this nested assembly, or `null` when attached to the outer root. */
  readonly ownerLink: string | null;

  /** Rigid placement of the child assembly in the outer model at rest. */
  readonly frame: IAutoMovieTransform;

  /** Mapping from child rig link ids to scoped outer link ids. */
  readonly linkMap: ReadonlyMap<string, string>;

  /** Mapping from child rig coordinate ids (joints, channels, shares, readings) to scoped ids. */
  readonly coordMap: ReadonlyMap<string, string>;
}
