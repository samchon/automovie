import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadAuthoredHumanDisplay } from "./prepareReadAuthoredHumanDisplay";

/** Read a settled display's demanded bones on the same clock as its full pose. */
export function prepareReadHumanBones(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested?: readonly AutoMovieHumanoidBone[],
  resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(
    person.performer.body,
    requested,
  ),
): (t: number) => IAutoMovieResolvedBones {
  return prepareReadAuthoredHumanDisplay(person, requested, resolve, (bones) =>
    bones.map((bone) =>
      bone === undefined
        ? undefined
        : {
            bone: bone.bone,
            localRotation: { ...bone.localRotation },
            worldRotation: { ...bone.worldRotation },
            worldPosition: { ...bone.worldPosition },
          },
    ),
  );
}
