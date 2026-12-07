import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { DigitAngles } from "./DigitAngles";

/**
 * Prepare blending two sets of joint angles linearly, axis by axis.
 */
export function handPrepareBlend(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): (ratio: number) => IAutoMovieMotionHumanPosture["joints"] {
  const bones: readonly {
    bone: AutoMovieHumanoidBone;
    from: DigitAngles;
    to: DigitAngles;
  }[] = [
    ...(Object.keys(from) as AutoMovieHumanoidBone[]),
    ...(Object.keys(to) as AutoMovieHumanoidBone[]).filter(
      (named: AutoMovieHumanoidBone): boolean => from[named] === undefined,
    ),
  ].map((bone: AutoMovieHumanoidBone) => ({
    bone,
    from: from[bone] ?? [0, 0, 0],
    to: to[bone] ?? [0, 0, 0],
  }));
  return (ratio: number): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, from: a, to: b } of bones)
      out[bone] = [
        a[0] + (b[0] - a[0]) * ratio,
        a[1] + (b[1] - a[1]) * ratio,
        a[2] + (b[2] - a[2]) * ratio,
      ];
    return out;
  };
}
