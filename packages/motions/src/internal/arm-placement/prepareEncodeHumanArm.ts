import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_CHART_SCALE";
import { prepareClampHumanArmJoint } from "../../internal/arm-trajectory/kinematics/prepareClampHumanArmJoint";
import { prepareReadHumanArmJointRotation } from "../../internal/arm-trajectory/kinematics/prepareReadHumanArmJointRotation";
import { prepareHumanArmChart } from "./prepareHumanArmChart";

/**
 * An arm's coordinates.
 * Parameter setup: The arm.
 * Returns: The reader of the coordinates at its clinical triples.
 */
export function prepareEncodeHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): IEncode {
  // The shoulder's planning chart, centred forward (`prepareHumanArmChart`).
  const chart = prepareHumanArmChart(setup).encode;
  const upper: ReturnType<typeof prepareReadHumanArmJointRotation> =
    prepareReadHumanArmJointRotation(setup, setup.bones.upper);
  const lower: ReturnType<typeof prepareClampHumanArmJoint> =
    prepareClampHumanArmJoint(setup, setup.bones.lower);
  const hand: ReturnType<typeof prepareClampHumanArmJoint> =
    prepareClampHumanArmJoint(setup, setup.bones.hand);
  function coordinates(
    angles: IAutoMovieMotionHumanArmClearance.IArm["upper"],
    elbow: readonly number[],
    wrist: readonly number[],
  ): number[] {
    const place: ReturnType<typeof chart> = chart(upper(angles));
    // An arm already past a range enters as it is shown, clamped.
    return [
      place.x * HUMAN_ARM_CHART_SCALE,
      place.y * HUMAN_ARM_CHART_SCALE,
      place.twist,
      ...elbow,
      ...wrist,
    ];
  }
  function encode(arm: IAutoMovieMotionHumanArmClearance.IArm): number[] {
    return coordinates(arm.upper, lower(arm.lower), hand(arm.hand));
  }
  function prepareSwivel(
    reference: readonly number[],
    angle: number,
  ): EncodeShoulder {
    const elbow: number[] = lower([angle, reference[4]!, reference[5]!]);
    const wrist: number[] = hand([reference[6]!, reference[7]!, reference[8]!]);
    return (
      angles: IAutoMovieMotionHumanArmClearance.IArm["upper"],
    ): number[] =>
      coordinates(angles, elbow, wrist);
  }
  return Object.assign(encode, { prepareSwivel });
}

/** Only the shoulder angles change along a swivel branch. */
type EncodeShoulder = (
  angles: IAutoMovieMotionHumanArmClearance.IArm["upper"],
) => number[];

interface IEncode {
  (arm: IAutoMovieMotionHumanArmClearance.IArm): number[];
  prepareSwivel(reference: readonly number[], angle: number): EncodeShoulder;
}
