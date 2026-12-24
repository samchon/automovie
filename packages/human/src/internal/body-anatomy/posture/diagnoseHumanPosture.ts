import type { IAutoMovieLoftContract } from "@automovie/interface";

import { DEFAULT_HUMANOID_ROM } from "../../humanoid-rom/DEFAULT_HUMANOID_ROM";
import type { IHumanAngleRange } from "../../humanoid-rom/IHumanAngleRange";
import type { IHumanJointLimits } from "../../humanoid-rom/IHumanJointLimits";
import type { IHumanPosture } from "./IHumanPosture";

/**
 * One finding for each angle of a drawn posture that the joint cannot take.
 *
 * The body is made as declared. A pose can only turn the joint inside its range, so it never
 * comes back to the posture in which its skin was shaped.
 *
 * The turn of a finger across the hand and the angles of the thumb are directions from the line
 * of the wrist and not turns of a joint, so they have no range here.
 *
 * @returns The findings, producer `human.inputs`, level 1.
 */
export function diagnoseHumanPosture(posture: IHumanPosture): IAutoMovieLoftContract.IDiagnostic[] {
  const { fingers }: IHumanPosture = posture;
  const angles: readonly IAngle[] = [
    { name: "shoulderAbduction", value: posture.shoulderAbduction, joint: "leftUpperArm", axis: "abduction" },
    { name: "elbowFlexion", value: posture.elbowFlexion, joint: "leftLowerArm", axis: "flexion" },
    { name: "hipAbduction", value: posture.hipAbduction, joint: "leftUpperLeg", axis: "abduction" },
    ...FINGERS.flatMap(([finger, joint]): IAngle[] => [
      { name: `fingers.${finger}.flexion`, value: fingers[finger].flexion, joint: `${joint}Proximal`, axis: "flexion" },
      { name: `fingers.${finger}.pip`, value: fingers[finger].pip, joint: `${joint}Intermediate`, axis: "flexion" },
      { name: `fingers.${finger}.dip`, value: fingers[finger].dip, joint: `${joint}Distal`, axis: "flexion" },
    ]),
  ];
  return angles.flatMap(({ name, value, joint, axis }): IAutoMovieLoftContract.IDiagnostic[] => {
    const range: IHumanAngleRange | null | undefined = DEFAULT_HUMANOID_ROM[joint]?.[axis];
    if (!range || (value >= range.min && value <= range.max)) return [];
    return [{
      producer: "human.inputs",
      level: 1,
      contract: "a drawn posture lies inside the range of its joints",
      detail: `posture.${name}: ${value} degrees, where the joint goes from ${range.min} to ${range.max}`,
    }];
  });
}

/** One angle of a posture and the axis that turns by it. Both sides have one range. */
interface IAngle {
  readonly name: string;
  readonly value: number;
  readonly joint: string;
  readonly axis: keyof Pick<IHumanJointLimits, "flexion" | "abduction">;
}

const FINGERS: readonly (readonly [finger: keyof IHumanPosture["fingers"], joint: string])[] = [
  ["index", "leftIndex"],
  ["middle", "leftMiddle"],
  ["ring", "leftRing"],
  ["little", "leftLittle"],
];
