import { AutoMovieCoreMath } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_FIT_VARIABLES_BODY } from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { range } from "../../body-fit/variables/prepare-human-fit-variables-bounds/range";

/**
 * Bring the angles a shape leaves out within a share of their own ranges.
 *
 * The whole-body fit keeps the same bounds, and it holds an angle that starts
 * outside them where it is.
 */
export function narrowSupportPosture(
  posture: IAutoMovieMotionHumanPosture,
  stated: ReadonlySet<AutoMovieHumanoidBone>,
  share: number,
): IAutoMovieMotionHumanPosture {
  const joints: Partial<
    Record<AutoMovieHumanoidBone, [number, number, number]>
  > = {};
  for (const variable of HUMAN_FIT_VARIABLES_BODY) {
    if (variable.kind !== "angle" || stated.has(variable.bone)) continue;
    const span: Readonly<IAutoMovieAngleRange> | null = range(variable);
    if (span === null) continue;
    const angles: [number, number, number] = (joints[variable.bone] ??= [
      ...(posture.joints[variable.bone] ?? [0, 0, 0]),
    ] as [number, number, number]);
    angles[variable.axis] = AutoMovieCoreMath.clamp(
      angles[variable.axis],
      span.min * share,
      span.max * share,
    );
  }
  return { ...posture, joints: { ...posture.joints, ...joints } };
}
