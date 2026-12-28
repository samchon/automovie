import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import type { IHumanLegBones } from "../IHumanLegBones";
import { HUMAN_LEG_BONES_HARA_DROP } from "./HUMAN_LEG_BONES_HARA_DROP";
import { HUMAN_LEG_BONES_HARA_DROP_SLOPE } from "./HUMAN_LEG_BONES_HARA_DROP_SLOPE";
import { HUMAN_LEG_BONES_HARA_LATERAL } from "./HUMAN_LEG_BONES_HARA_LATERAL";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "./HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";

const RADIAN: number = Math.PI / 180;
const POSTURE_A_TAN: number = AutoMovieGeometryMath.tan(
  HUMAN_POSTURE_A.hipAbduction * RADIAN,
);
const TRIG: Float64Array = new Float64Array(2);

/**
 * The left leg's joint centres.
 *
 * The heights give the bones their lengths in the stance of the A-pose. Another lean turns the same
 * bones about the hip, so the ankle rises or sinks a little with it.
 *
 * @param input Heights of the joints, place of the hip forward and posture.
 * @returns The centres; the hip is above the knee and the knee above the ankle.
 * @throws {Error} When the ankle's height is not positive or the joints are not stacked.
 */
export function humanLegBonesOf(
  input: IHumanLegBones.IInput,
): IHumanLegBones.IBones {
  const { hipHeight: hipY, kneeHeight: kneeY }: IHumanLegBones.IInput = input;
  if (input.ankleHeight <= 0)
    throw new Error("A leg needs a positive ankle height");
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
  const lean: number = POSTURE_A_TAN * drop;
  const turn: number = (input.hipAbduction -
    HUMAN_POSTURE_A.hipAbduction) *
    RADIAN;
  let sin: number = 0;
  let cos: number = 1;
  if (turn !== 0) {
    AutoMovieGeometryBinary64Operations.writeSineCosine(turn, TRIG, 0);
    sin = TRIG[0]!;
    cos = TRIG[1]!;
  }
  const down: number = drop * cos - lean * sin;
  const out: number = lean * cos + drop * sin;
  const raised: number = drop - down;

  // The knee on the straight line from the hip to the ankle, in both planes:
  // the extended knee of the Neutral-0 position.
  const share: number = (hipY - kneeY) / drop;
  // The frame's origin is the ankles' midpoint, so the ankle stands at 0.
  const hip: AutoMovieVector3Tuple = [input.hipForward, hipY, hipZ];
  const knee: AutoMovieVector3Tuple = [
    input.hipForward * (1 - share),
    kneeY + share * raised,
    hipZ + share * out,
  ];
  const ankle: AutoMovieVector3Tuple = [
    0,
    input.ankleHeight + raised,
    hipZ + out,
  ];
  return { hip, knee, ankle };
}
