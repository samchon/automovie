import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type {
  IDirect,
} from "./prepare-assemble-selected-human-posture/IDirect";
import type {
  ISelected,
} from "./prepare-assemble-selected-human-posture/ISelected";
import { turnHumanPosture } from "./turnHumanPosture";

/** Assemble the root, turned goals and only the joints a track writes. */
export function prepareAssembleSelectedHumanPosture(
  body: IAutoMovieMotionHumanBody,
  selected: readonly IAutoMovieBone[],
): (posture: IAutoMovieMotionHumanPosture, base?: IAutoMoviePose) => ISelected {
  const projection: IAutoMovieClampPose.IPrepared = body.projection;
  const skeleton: string = body.skeleton.id;
  const bones: readonly IDirect[] = selected.map(
    ({ bone }: IAutoMovieBone): IDirect => ({
      bone,
      index: AutoMovieEngineBoneIndex[bone],
    }),
  );
  const boneCount: number = bones.length;
  return (
    posture: IAutoMovieMotionHumanPosture,
    base?: IAutoMoviePose,
  ): ISelected => {
    let kept: (IAutoMovieJointPose | undefined)[] | undefined;
    if (base !== undefined) {
      kept = [];
      const baseJoints: readonly IAutoMovieJointPose[] = base.joints;
      for (let i: number = 0; i < baseJoints.length; ++i) {
        const joint: IAutoMovieJointPose = baseJoints[i]!;
        kept[AutoMovieEngineBoneIndex[joint.bone]] = joint;
      }
    }

    // The turn first, so a goal the turn refuses is refused before any clamp.
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnHumanPosture(posture);
    const root: NonNullable<IAutoMoviePose["root"]> =
      AutoMovieEngineTransform.of({ ...turned.position }, turned.rotation);

    // A direct joint's clamped record is made from its three angles; a base
    // record and a joint left at zero go through the record clamp.
    const sourceJoints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
    const joints: IAutoMovieJointPose[] = new Array<IAutoMovieJointPose>(
      boneCount,
    );
    for (let i: number = 0; i < boneCount; ++i) {
      const { bone, index }: IDirect = bones[i]!;
      const set: readonly [number, number, number] | undefined =
        sourceJoints[bone];
      joints[i] =
        set === undefined
          ? projection.joints(
              kept?.[index] ?? { bone, flexion: 0, abduction: 0, twist: 0 },
            )
          : projection.values(bone, set[0], set[1], set[2]);
    }
    return {
      posture,
      pose: { skeleton, root, joints },
      limbs: turned.limbs,
      ...(base === undefined ? {} : { base }),
    };
  };
}
