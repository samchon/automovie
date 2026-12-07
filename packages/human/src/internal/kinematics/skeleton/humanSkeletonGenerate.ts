import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeleton,
} from "@automovie/interface";

import { humanSkeletonPrepare } from "./humanSkeletonPrepare";

/**
 * Derive one lightweight Human skeleton and apply its supplied pose. Omitted
 * pose fields use anatomical neutral. Bounds are applied by default. Pass
 * false to evaluate the requested scalars directly. Returns bind bones, posed
 * placements and the changed clamp requests.
 */
export function humanSkeletonGenerate(
  params: IAutoMovieHumanParameters,
  clamp: boolean = true,
): IAutoMovieHumanSkeleton.IOutput {
  return humanSkeletonPrepare(params)(params.pose ?? {}, clamp);
}
