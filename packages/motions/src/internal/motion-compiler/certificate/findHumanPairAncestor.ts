import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

/**
 * The deepest bone that carries both bones of a pair, whose motion leaves the
 * pair's distance unchanged, or undefined where a limb closes below it: a closed
 * limb follows its goal and not that bone.
 *
 * hpp-core's `SolidSolidCollision::computeCoefficients` walks the same chain,
 * from one body over the common ancestor to the other
 * (`src/continuous-validation/solid-solid-collision.cc` at commit
 * bc815168ed1b95608acf4d42c659827a5fc79ba0, BSD-2-Clause, Copyright (c) 2014,
 * 2015, 2016, 2018 CNRS, Florent Lamiraux, Joseph Mirabel and Diane Bury).
 */
export function findHumanPairAncestor(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  first: AutoMovieHumanoidBone,
  second: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone | undefined {
  const closed: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    tracks.flatMap((track): AutoMovieHumanoidBone[] => {
      if (track.type !== "limb") return [];
      const { upper, lower, effector } = body.chains[track.limb]!.chain;
      return [upper, lower, effector];
    }),
  );
  const above: readonly AutoMovieHumanoidBone[] = ancestry(first);
  const below: AutoMovieHumanoidBone[] = [];
  for (const bone of ancestry(second)) {
    const place: number = above.indexOf(bone);
    if (place !== -1)
      return [...above.slice(0, place), ...below].some((own) => closed.has(own))
        ? undefined
        : bone;
    below.push(bone);
  }
  return undefined;

  function ancestry(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone[] {
    const chain: AutoMovieHumanoidBone[] = [];
    for (
      let own: AutoMovieHumanoidBone | null = bone;
      own !== null;
      own = body.bones[AutoMovieCoreBoneIndex[own]]!.parent
    )
      chain.push(own);
    return chain;
  }
}
