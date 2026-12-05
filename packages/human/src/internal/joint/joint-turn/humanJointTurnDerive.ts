import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieQuaternionTuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral, IAutoMovieHumanSkeletonMath } from "@automovie/interface";
import { HUMAN_NEUTRAL_WRIST_TWIST } from "../../rest-pose/neutral/HUMAN_NEUTRAL_WRIST_TWIST";
import { humanPelvicShareJoint } from "../../anatomical-support/pelvic-share/humanPelvicShareJoint";
import { humanSkeletonMathBoneAxes } from "../../kinematics/skeleton-math/humanSkeletonMathBoneAxes";
import { humanSkeletonMathFromAxisAngle } from "../../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathUnit } from "../../kinematics/skeleton-math/humanSkeletonMathUnit";
import { AutoMovieHumanPoseChannels } from "../pose-channels/AutoMovieHumanPoseChannels";

/**
 * Every joint's largest turn.
 *
 * @param neutral The body's anatomical neutral.
 * @param joints Its bind skeleton.
 * @returns Per joint, radians, at most a half turn.
 */
export function humanJointTurnDerive(
  neutral: IAutoMovieHumanNeutral.IOutput,
  joints: readonly IAutoMovieHumanJointCentres.IJoint[],
): Map<string, number> {
  const standing: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map(
    neutral.joints.map(
      (
        j: IAutoMovieHumanJointCentres.IJoint,
      ): [string, IAutoMovieHumanJointCentres.IJoint] => [j.bone, j],
    ),
  );
  const parentOf: Map<string, string | null> = new Map(
    joints.map(
      (j: IAutoMovieHumanJointCentres.IJoint): [string, string | null] => [
        j.bone,
        j.parent,
      ],
    ),
  );
  function relative(bone: string, q: AutoMovieQuaternionTuple): number {
    const parent: string | null = parentOf.get(bone) ?? null;
    const p: AutoMovieQuaternionTuple =
      parent === null ? [0, 0, 0, 1] : neutral.turns.get(parent)!;
    const r: AutoMovieQuaternionTuple = humanSkeletonMathMultiply(
      humanSkeletonMathMultiply([-p[0], -p[1], -p[2], p[3]], q),
      neutral.turns.get(bone)!,
    );
    return 2 * Math.acos(Math.min(1, Math.abs(r[3])));
  }
  const out: Map<string, number> = new Map(
    joints.map((j: IAutoMovieHumanJointCentres.IJoint): [string, number] => [
      j.bone,
      relative(j.bone, [0, 0, 0, 1]),
    ]),
  );
  function raise(bone: string, angle: number): void {
    out.set(bone, Math.min(Math.PI, Math.max(out.get(bone) ?? 0, angle)));
  }
  for (const [
    path,
    template,
    axis,
    sign,
    min,
    max,
  ] of AutoMovieHumanPoseChannels) {
    // Translations and the jaw's millimetres are not turns of a limb, and a
    // knee's rotation exists only with the knee bent, inside its flexion's turn.
    if (axis === "forward" || axis === "lateral") continue;
    if (path.startsWith("head.") || path.endsWith("knee.rotation")) continue;
    for (const side of template.includes("<side>")
      ? ["left", "right"]
      : [""]) {
      const bone: string = template.replace("<side>", side);
      const own: IAutoMovieHumanJointCentres.IJoint | undefined =
        standing.get(bone);
      if (own === undefined) continue;
      const axes: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes(
        bone,
        humanSkeletonMathUnit(
          AutoMovieEngineSolidVector.sub(own.toward, own.position),
        ),
        standing,
      );
      const forearm: boolean = bone.endsWith("LowerArm") && axis === "twist";
      const share: number = forearm
        ? 1 - HUMAN_NEUTRAL_WRIST_TWIST
        : axis === "abduction"
          ? 1 - (neutral.resting.get(bone) ?? 0) / 180
          : 1;
      for (const value of [min, max]) {
        const turned: number = path.endsWith("hip.flexion")
          ? humanPelvicShareJoint(value)
          : value;
        raise(
          bone,
          relative(
            bone,
            humanSkeletonMathFromAxisAngle(
              axes[axis],
              sign * turned * share,
            ),
          ),
        );
        if (forearm)
          raise(
            `${side}Hand`,
            relative(
              `${side}Hand`,
              humanSkeletonMathFromAxisAngle(
                axes.twist,
                sign * value * HUMAN_NEUTRAL_WRIST_TWIST,
              ),
            ),
          );
      }
    }
  }
  return out;
}
