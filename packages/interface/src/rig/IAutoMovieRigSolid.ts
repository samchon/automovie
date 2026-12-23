import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieRigSolidCylinder } from "./IAutoMovieRigSolidCylinder";
import type { IAutoMovieRigSolidGround } from "./IAutoMovieRigSolidGround";
import type { IAutoMovieRigSolidMesh } from "./IAutoMovieRigSolidMesh";

/** A solid of a link, in link axes. Its `kind` tells the shape. */
export type IAutoMovieRigSolid =
  | IAutoMoviePhysicalShape
  | IAutoMovieRigSolidCylinder
  | IAutoMovieRigSolidMesh
  | IAutoMovieRigSolidGround;
