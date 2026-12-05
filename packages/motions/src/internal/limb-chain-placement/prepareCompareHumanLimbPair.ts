import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { HumanLimbJointOrder as JointOrder } from "./HumanLimbJointOrder";
import { compareHumanLimbPair } from "./compareHumanLimbPair";
import { humanLimbOrderKey as key } from "./humanLimbOrderKey";
import { prepareHumanLimbJointOrder } from "./prepareHumanLimbJointOrder";
import { opposite as humanArmMirrorOpposite } from "../arm-trajectory/human-arm-mirror/opposite";

/** Prepare the joint order of a binding's own rig records and their image. */
export function prepareCompareHumanLimbPair(
  bones: readonly AutoMovieHumanoidBone[],
): typeof compareHumanLimbPair {
  const originalOrder: JointOrder = prepareHumanLimbJointOrder(bones);
  const reflectedOrder: JointOrder = prepareHumanLimbJointOrder(
    bones.map((bone: AutoMovieHumanoidBone) => humanArmMirrorOpposite(bone)),
  );
  return (original, goals, image, reflected): number => {
    const a: string = key(original, goals, originalOrder);
    const b: string = key(image, reflected, reflectedOrder);
    return a <= b ? (a === b ? 0 : -1) : 1;
  };
}
