import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A solid onto which a frame can be laid, with a box around it. */
export interface ILandingSolid {
  /** The link that carries it, or the world for a ground, which is stated in world metres. */
  readonly link: IAutoMovieResolvedFrameFixed;

  readonly solid: IAutoMovieRigSolid;

  /** A box in which all of the solid lies, in the axes of `link`. */
  readonly box: {
    readonly at: IAutoMovieRigidTransform;
    readonly half: IAutoMovieVector3;
  };
}
