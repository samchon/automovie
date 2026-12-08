import type {
  IAutoMovieGait,
  IAutoMovieMotion,
  IAutoMovieProfile,
} from "@automovie/interface";

import { assertUniqueProfileGaitNames } from "./assertUniqueProfileGaitNames";
import { prepareGaitMotion } from "./prepareGaitMotion";

/**
 * Synthesize each uniquely named profile gait into a clip targeting the
 * supplied skeleton id, in the profile's own gait order; absent gaits yield an
 * empty list. This assigns clinical controls and identity without
 * inspecting body geometry.
 */
export function bindProfileGaits(
  profile: IAutoMovieProfile,
  skeleton: string,
  samples: number,
): IAutoMovieMotion[] {
  const gaits: IAutoMovieGait[] = profile.gaits ?? [];
  assertUniqueProfileGaitNames(gaits);
  return gaits.map((gait: IAutoMovieGait): IAutoMovieMotion =>
    prepareGaitMotion(skeleton, gait, samples)(`${profile.id}:${gait.name}`),
  );
}
