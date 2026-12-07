import type {
  IAutoMovieBuiltEnvelopeCorner,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";

import { envelopeFaceCorners } from "./envelopeFaceCorners";
import { environmentEnvelopeFaces } from "./environmentEnvelopeFaces";

export function environmentEnvelopeCorners(
  environment: IAutoMovieBuiltEnvironment,
): IAutoMovieBuiltEnvelopeCorner[] {
  return envelopeFaceCorners(environmentEnvelopeFaces(environment));
}
