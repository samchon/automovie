import type {
  IAutoMovieValidateSoftBodyDomain,
  IAutoMovieValidation,
} from "@automovie/interface";

import { shortestIndexedSoftClothRest } from "../soft-body-topology/shortestIndexedSoftClothRest";
import { inspectSoftBodyDomain } from "./inspectSoftBodyDomain";

/** Validate a domain, reading an indexed cloth's shortest rest edge. */
export function validateSoftBodyDomain(
  props: IAutoMovieValidateSoftBodyDomain.IProps,
): IAutoMovieValidation {
  return inspectSoftBodyDomain(props, shortestIndexedSoftClothRest);
}
