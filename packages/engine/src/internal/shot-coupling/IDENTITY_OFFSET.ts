import { IAutoMovieTransform } from "@automovie/interface";
import { identity } from "../rigid-transforms/transform";


/**
 * Default child frame when the author gives no offset.
 */
export const IDENTITY_OFFSET: IAutoMovieTransform =
  identity();
