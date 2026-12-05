import { IAutoMovieGait, IAutoMovieMotion, type IAutoMovieProfile } from "@automovie/interface";
import { prepareGaitMotion } from "./prepareGaitMotion";

function assertUniqueProfileGaitNames(gaits: readonly IAutoMovieGait[]): void {
  for (let i: number = 0; i < gaits.length; ++i)
    for (let k: number = 0; k < i; ++k)
      if (gaits[k]!.name === gaits[i]!.name)
        throw new Error(`duplicate profile gait name ${gaits[i]!.name}`);
}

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
