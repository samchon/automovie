import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "./prepareAssembleHumanPosture";
import { turnHumanPosture } from "./turnHumanPosture";

/**
 * The assembly of a posture, built from the assembly of another posture of the
 * same body: every bone whose direct angles are exactly the other posture's
 * keeps that assembly's clamped record, and only the others are clamped again.
 * A plan that reads one instant under several variations (an arm let out, a
 * root shifted) assembles the instant once and derives the rest.
 * Parameter body: The performer's body.
 * Returns: The reader, from an assembly of this body (`prepareAssembleHumanPosture`),
 * left unchanged, and the posture to assemble, of the posture's assembly: the
 * pose `prepareAssembleHumanPosture` gives it, value for value, sharing every record
 * whose bone's angles did not change, and the root itself when the root and
 * heading did not.
 */
export function prepareDeriveHumanPosture(
  body: IAutoMovieMotionHumanBody,
): (
  assembled: IAutoMovieMotionHumanPosture.IAssembled,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture.IAssembled {
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const clamp: IAutoMovieClampPose.IJoints = body.projection.joints;
  const skeleton: string = body.skeleton.id;
  const bones: readonly IAutoMovieJointPose["bone"][] = body.skeleton.bones.map(
    ({ bone }): IAutoMovieJointPose["bone"] => bone,
  );
  return (
    assembled: IAutoMovieMotionHumanPosture.IAssembled,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture.IAssembled => {
    const from: IAutoMovieMotionHumanPosture = assembled.posture;
    const before: readonly IAutoMovieJointPose[] = assembled.pose.joints;
    if (
      from.rotation !== undefined ||
      posture.rotation !== undefined ||
      assembled.base !== undefined ||
      assembled.pose.root === null ||
      before.length !== bones.length
    )
      return assemble(posture, assembled.base);

    // Each bone's record: the other assembly's where the angles are the same.
    let joints: IAutoMovieJointPose[] | undefined;
    for (const [i, bone] of bones.entries()) {
      const old: readonly [number, number, number] | undefined =
        from.joints[bone];
      const set: readonly [number, number, number] | undefined =
        posture.joints[bone];
      if (
        old === set ||
        (old !== undefined &&
          set !== undefined &&
          Object.is(old[0], set[0]) &&
          Object.is(old[1], set[1]) &&
          Object.is(old[2], set[2]))
      )
        continue;
      joints ??= before.slice();
      joints[i] = clamp(
        set === undefined
          ? { bone, flexion: 0, abduction: 0, twist: 0 }
          : { bone, flexion: set[0], abduction: set[1], twist: set[2] },
      );
    }

    // The root: the other assembly's own when root and heading are the same.
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnHumanPosture(posture);
    const placed: boolean =
      Object.is(from.root.x, posture.root.x) &&
      Object.is(from.root.y, posture.root.y) &&
      Object.is(from.root.z, posture.root.z) &&
      Object.is(from.yaw, posture.yaw) &&
      Object.is(from.pitch, posture.pitch) &&
      Object.is(from.roll, posture.roll);
    const root: NonNullable<IAutoMoviePose["root"]> = placed
      ? assembled.pose.root
      : AutoMovieEngineTransform.of({ ...turned.position }, turned.rotation);
    return {
      posture,
      pose: { skeleton, root, joints: joints ?? assembled.pose.joints },
      limbs: turned.limbs,
    };
  };
}
