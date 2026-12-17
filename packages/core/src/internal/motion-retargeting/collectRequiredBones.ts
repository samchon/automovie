import {
  AutoMovieHumanoidBone,
  IAutoMovieKeyframe,
  type IAutoMovieHumanoidRetargetProps,
  type IAutoMoviePlantChain,
  type IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieCoreBoneNames } from "../../kinematics/skeleton/AutoMovieCoreBoneNames";
import { AutoMovieCoreHumanoidLegChains } from "../../motion/retarget/AutoMovieCoreHumanoidLegChains";
import { AutoMovieCoreText } from "../../text/AutoMovieCoreText";
import { contactSiteChain } from "./contactSiteChain";

export function collectRequiredBones(
  props: IAutoMovieHumanoidRetargetProps,
): AutoMovieHumanoidBone[] {
  const unseen: Set<AutoMovieHumanoidBone> = new Set(AutoMovieCoreBoneNames);
  unseen.delete("hips");
  if (props.contacts?.enabled !== false && props.contacts?.plants?.length)
    for (const chain of AutoMovieCoreHumanoidLegChains)
      if (
        props.contacts.plants.some(({ foot }): boolean => foot === chain.effector)
      ) {
        unseen.delete(chain.upper);
        unseen.delete(chain.lower);
        unseen.delete(chain.effector);
      }
  if (props.contacts?.enabled !== false)
    for (const { site } of props.contacts?.sites ?? []) {
      const { upper, lower, effector }: IAutoMoviePlantChain =
        contactSiteChain(site);
      unseen.delete(upper);
      unseen.delete(lower);
      unseen.delete(effector);
    }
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
  return AutoMovieCoreBoneNames.filter(
    (bone: AutoMovieHumanoidBone): boolean => !unseen.has(bone),
  ).sort(AutoMovieCoreText.compareCodeUnits);
}
