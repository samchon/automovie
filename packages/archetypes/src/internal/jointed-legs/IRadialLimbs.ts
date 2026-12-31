import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointBall,
} from "@automovie/interface";

/** Soft limbs spread evenly round the model's `Z` axis, such as tentacles. */
export interface IRadialLimbs<D extends string> {
  /** Raw counts of limbs and links. */
  count: IAutoMovieCountedGroup.ICount;
  links: IAutoMovieCountedGroup.ICount;

  /** One indexed name pair or the names of a fixed cycle of limbs. */
  names: readonly { part: string; joint: string; rides?: string }[];

  /** Attachments stated once per limb, such as a moving rim. */
  attachment?: IAutoMovieModelDeclaration.IGroupBody<D>;

  /** A limb's radius. */
  radius: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The middle of its root, the first limb's toward `+X`. */
  root: IRadialLimbs.IPlace<D>;

  /** The middle of its tip. */
  tip: IRadialLimbs.IPlace<D>;

  /** How far each joint turns; positive flexion spreads the limb outward. */
  limits: Pick<IAutoMovieModelJointBall, "flexion" | "abduction" | "twist">;

  /** The limbs' colour. */
  color: string;
}
export namespace IRadialLimbs {
  /** A place in the half plane of a limb. */
  export interface IPlace<D extends string> {
    /** Along `Z`. */
    along: IAutoMovieModelDeclaration.IBind<number, D>;

    /** From the `Z` axis. */
    out: IAutoMovieModelDeclaration.IBind<number, D>;
  }
}
