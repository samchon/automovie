import type {
  IAutoMovieHumanJointRange,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import type { IHumanAngleRange } from "../../humanoid-rom/IHumanAngleRange";
import type { IHumanJointLimits } from "../../humanoid-rom/IHumanJointLimits";
import { humanJointLimits } from "../../humanoid-rom/humanJointLimits";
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
 * @param ranges Joints of this person that go otherwise than usual.
 * @returns The findings, producer `human.inputs`, level 1.
 */
export function diagnoseHumanPosture(
  posture: IHumanPosture,
  ranges?: readonly IAutoMovieHumanJointRange[],
): IAutoMovieLoftContract.IDiagnostic[] {
  const limits: Readonly<Partial<Record<string, IHumanJointLimits>>> = humanJointLimits(
    ranges,
  );
  const { fingers }: IHumanPosture = posture;
  const angles: readonly IAngle[] = [
    { name: "shoulderAbduction", value: posture.shoulderAbduction, joint: "UpperArm", axis: "abduction" },
    { name: "elbowFlexion", value: posture.elbowFlexion, joint: "LowerArm", axis: "flexion" },
    { name: "hipAbduction", value: posture.hipAbduction, joint: "UpperLeg", axis: "abduction" },
    ...FINGERS.flatMap(([finger, joint]): IAngle[] => [
      { name: `fingers.${finger}.flexion`, value: fingers[finger].flexion, joint: `${joint}Proximal`, axis: "flexion" },
      { name: `fingers.${finger}.pip`, value: fingers[finger].pip, joint: `${joint}Intermediate`, axis: "flexion" },
      { name: `fingers.${finger}.dip`, value: fingers[finger].dip, joint: `${joint}Distal`, axis: "flexion" },
    ]),
  ];
  return angles.flatMap((
    { name, value, joint, axis },
  ): IAutoMovieLoftContract.IDiagnostic[] => {
    const [left, right] = ["left", "right"].map((
      side,
    ): IHumanAngleRange | null | undefined =>
      limits[side + joint]?.[axis]);
    if (!left || !right) return [];
    // Both sides are drawn alike, so the narrower end of both holds.
    const range: IHumanAngleRange = { min: Math.max(left.min, right.min), max: Math.min(left.max, right.max) };
    if (value >= range.min && value <= range.max) return [];
    return [{
      producer: "human.inputs",
      level: 1,
      contract: "a drawn posture lies inside the range of its joints",
      detail: `posture.${name}: ${value} degrees, where the joint goes from ${range.min} to ${range.max}`,
    }];
  });
}

/** One angle of a posture and the axis that turns by it, on both sides. */
interface IAngle {
  readonly name: string;
  readonly value: number;
  /** The joint without its side. */
  readonly joint: string;
  readonly axis: keyof Pick<IHumanJointLimits, "flexion" | "abduction">;
}

const FINGERS: readonly (readonly [finger: keyof IHumanPosture["fingers"], joint: string])[] = [
  ["index", "Index"],
  ["middle", "Middle"],
  ["ring", "Ring"],
  ["little", "Little"],
];
