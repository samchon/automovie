import type { AutoMovieQuaternionTuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral, IAutoMovieHumanSkeletonMath } from "@automovie/interface";
import { AutoMovieHumanNeutral } from "../../../skeleton/AutoMovieHumanNeutral";
import { AutoMovieHumanPelvicShare } from "../../../skeleton/AutoMovieHumanPelvicShare";
import { AutoMovieHumanPoseChannels } from "../../../skeleton/AutoMovieHumanPoseChannels";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function derive(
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
    const r: AutoMovieQuaternionTuple = AutoMovieHumanSkeletonMath.multiply(
      AutoMovieHumanSkeletonMath.multiply([-p[0], -p[1], -p[2], p[3]], q),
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
      const axes: IAutoMovieHumanSkeletonMath.IAxes = AutoMovieHumanSkeletonMath.boneAxes(
        bone,
        AutoMovieHumanSkeletonMath.unit(
          AutoMovieHumanSkeletonMath.sub(own.toward, own.position),
        ),
        standing,
      );
      const forearm: boolean = bone.endsWith("LowerArm") && axis === "twist";
      const share: number = forearm
        ? 1 - AutoMovieHumanNeutral.WRIST_TWIST
        : axis === "abduction"
          ? 1 - (neutral.resting.get(bone) ?? 0) / 180
          : 1;
      for (const value of [min, max]) {
        const turned: number = path.endsWith("hip.flexion")
          ? AutoMovieHumanPelvicShare.joint(value)
          : value;
        raise(
          bone,
          relative(
            bone,
            AutoMovieHumanSkeletonMath.fromAxisAngle(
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
              AutoMovieHumanSkeletonMath.fromAxisAngle(
                axes.twist,
                sign * value * AutoMovieHumanNeutral.WRIST_TWIST,
              ),
            ),
          );
      }
    }
  }
  return out;
}
