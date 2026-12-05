import { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieEngineTransform } from "../../math/AutoMovieEngineTransform";

/**
 * Default child frame when the author gives no offset.
 */
export const IDENTITY_OFFSET: IAutoMovieTransform =
  AutoMovieEngineTransform.identity();
