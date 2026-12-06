import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactDigit } from "./IContactDigit";
import type { IDigit } from "./IDigit";

/** A digit contact bound to its target frame at its key. */
export interface IBoundContact {
  axis: string;
  digit: IDigit;
  authored: IContactDigit;
  frame: IAutoMovieRigidTransform;
  outward: IAutoMovieVector3;
}
