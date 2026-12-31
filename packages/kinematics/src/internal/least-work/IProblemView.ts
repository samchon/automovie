import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieKinematicsWorkSharing } from "../../services/AutoMovieKinematicsWorkSharing";
import type { IProblemImage } from "./IProblemImage";
import type { IProblemNames } from "./IProblemNames";
import type { ISpanProblem } from "./ISpanProblem";

/** One problem as it is written: from its own frame and through one image. */
export interface IProblemView {
  /** Exact identities for operations that read a whole rig. */
  readonly rigNumber: (rig: IAutoMovieResolvedRig) => number;

  /** What was asked. */
  readonly props: AutoMovieKinematicsWorkSharing.IProps;

  /** The problem. */
  readonly problem: ISpanProblem;

  /** Its frame in the world. */
  readonly frame: IAutoMovieRigidTransform;

  /** How it is shown. */
  readonly image: IProblemImage;

  /** The numbers that stand for links and coordinates, by body. */
  readonly names: ReadonlyMap<number, IProblemNames>;
}
