import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import type { IHumanLegBones } from "../IHumanLegBones";
import { HUMAN_LEG_BONES_HARA_DROP } from "./HUMAN_LEG_BONES_HARA_DROP";
import { HUMAN_LEG_BONES_HARA_DROP_SLOPE } from "./HUMAN_LEG_BONES_HARA_DROP_SLOPE";
import { HUMAN_LEG_BONES_HARA_LATERAL } from "./HUMAN_LEG_BONES_HARA_LATERAL";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "./HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";
import { HUMAN_LEG_BONES_HIP } from "./HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "./HUMAN_LEG_BONES_KNEE";

/**
 * The left leg's joint centres.
 *
 * The heights give the bones their lengths in the stance of the A-pose. Another lean turns the same
 * bones about the hip, so the ankle rises or sinks a little with it.
 *
 * @param input Stature, ankle height, posture and any observed place.
 * @returns The centres; the hip is above the knee and the knee above the ankle.
 * @throws {Error} When an input is not positive or the joints are not stacked.
 */
export function humanLegBonesOf(
  input: IHumanLegBones.IInput,
): IHumanLegBones.IBones {
  if (input.stature <= 0 || input.ankleHeight <= 0)
    throw new Error("A leg needs a positive stature and ankle height");

  // Each observed height replaces only its own stature estimate.
  const hipY: number = input.hipHeight ?? HUMAN_LEG_BONES_HIP * input.stature;
  const kneeY: number = input.kneeHeight ??
    HUMAN_LEG_BONES_KNEE * input.stature;
  if (hipY <= kneeY || kneeY <= input.ankleHeight)
    throw new Error("The hip, knee and ankle must stand one above the other");

  // Hara's length from the spines to the medial malleolus: the spines stand
  // `drop` over the hip centre and `drop` itself grows with the length. The
  // ankle centre lies midway between the malleoli, so its height is theirs.
  const length: number =
    (hipY + HUMAN_LEG_BONES_HARA_DROP - input.ankleHeight) /
      (1 - HUMAN_LEG_BONES_HARA_DROP_SLOPE);
  const hipZ: number =
    HUMAN_LEG_BONES_HARA_LATERAL +
      HUMAN_LEG_BONES_HARA_LATERAL_SLOPE * length;

  // The way from the hip to the ankle, down and outward, first in the stance of the heights.
  const drop: number = hipY - input.ankleHeight;
  const lean: number = Math.tan(HUMAN_POSTURE_A.hipAbduction * RADIAN) * drop;
  const turn: number = (input.hipAbduction - HUMAN_POSTURE_A.hipAbduction) * RADIAN;
  const down: number = drop * Math.cos(turn) - lean * Math.sin(turn);
  const out: number = lean * Math.cos(turn) + drop * Math.sin(turn);
  const raised: number = drop - down;

  // The knee on the straight line from the hip to the ankle, in both planes:
  // the extended knee of the Neutral-0 position.
  const share: number = (hipY - kneeY) / drop;
  // The frame's origin is the ankles' midpoint, so the ankle stands at 0.
  const hip: AutoMovieVector3Tuple = [input.hipForward, hipY, hipZ];
  const knee: AutoMovieVector3Tuple = [input.hipForward * (1 - share), kneeY + share * raised, hipZ + share * out];
  const ankle: AutoMovieVector3Tuple = [0, input.ankleHeight + raised, hipZ + out];
  const whole: number = Math.hypot(input.hipForward, down, out);
  return {
    hip,
    knee,
    ankle,
    femur: share * whole,
    tibia: (1 - share) * whole,
  };
}

const RADIAN: number = Math.PI / 180;
