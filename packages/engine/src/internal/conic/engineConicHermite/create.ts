import type {
  IAutoMovieConicHermite,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { prepare } from "./prepare";

/** Prepare a convex G2 end approximation, or a finite-arithmetic failure. */
export function create(
  a: number,
  b: number,
  r: number,
  shared: number,
): IAutoMovieGeometryError.IResult<IAutoMovieConicHermite.IPatch | null> {
  return prepare(NUMBER, a, b, r, shared);
}
