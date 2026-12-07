import {
  AutoMovieHumanoidBone,
  IAutoMovieKeyframe,
  type IAutoMovieHumanoidRetargetProps,
  type IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieEngineBoneNames } from "../../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";

export function collectRequiredBones(
  props: IAutoMovieHumanoidRetargetProps,
): AutoMovieHumanoidBone[] {
  const unseen: Set<AutoMovieHumanoidBone> = new Set(AutoMovieEngineBoneNames);
  unseen.delete("hips");
  props.requiredBones?.forEach((bone: AutoMovieHumanoidBone): void => {
    unseen.delete(bone);
  });
  if (unseen.size !== 0)
    props.motion.keyframes.some(({ pose }: IAutoMovieKeyframe): boolean =>
      pose.joints.some((joint: IAutoMoviePose["joints"][number]): boolean => {
        unseen.delete(joint.bone);
        return unseen.size === 0;
      }),
    );
  return AutoMovieEngineBoneNames.filter(
    (bone: AutoMovieHumanoidBone): boolean => !unseen.has(bone),
  ).sort(AutoMovieEngineText.compareCodeUnits);
}
