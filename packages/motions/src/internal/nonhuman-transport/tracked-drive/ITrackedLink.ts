import type {
  IAutoMovieArticulatedRig,
  IAutoMovieTransform,
} from "@automovie/interface";

/** A tracked vehicle's rig link with its rest frame in the chassis frame. */
export interface ITrackedLink<Link extends string> {
  /** The rig's bone. */
  bone: IAutoMovieArticulatedRig.IBone<Link>;

  /** The bone's rest frame in the chassis frame. */
  rest: IAutoMovieTransform;
}
