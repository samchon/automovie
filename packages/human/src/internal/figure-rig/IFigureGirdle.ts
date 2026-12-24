import type {
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
} from "@automovie/interface";

import type { IGirdleLaw } from "./IGirdleLaw";

/** The part between the chest and an upper arm, which rises with the arm. */
export interface IFigureGirdle extends IGirdleLaw {
  /** The upper arm that it carries. */
  readonly carries: string;

  /** The part itself. Its solids and its mass are those of the chest. */
  readonly link: IAutoMovieRigLink;

  /** The joint at the breastbone, which turns by `axes`. */
  readonly joint: IAutoMovieRigJoint;
}
