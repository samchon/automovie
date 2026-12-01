import {
  AutoMovieEngineKinematicsJointRotation,
  type AutoMovieEngineKinematicsTypes,
  AutoMovieEngineMath,
  AutoMovieEngineSwivelJointReadings,
} from "@automovie/engine";
import type {
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_FLOOR } from "./HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "./HUMAN_BEND_ENCLOSURE_SLACK";
import { humanBendEnclosureAt } from "./humanBendEnclosureAt";
import { humanBendEnclosureCircular } from "./humanBendEnclosureCircular";
import { humanBendEnclosureMiddle } from "./humanBendEnclosureMiddle";
import { humanBendEnclosureOuter } from "./humanBendEnclosureOuter";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { prepareHumanBendUnmadeBound } from "./prepareHumanBendUnmadeBound";
import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";
import { HUMAN_BEND_STRAIN_UNMADE } from "./HUMAN_BEND_STRAIN_UNMADE";
import { humanBendStrainHalvesOf } from "./humanBendStrainHalvesOf";
import { humanBendStrainShare } from "./humanBendStrainShare";
import type { IHumanBendBoundProps } from "./IHumanBendBoundProps";

/*
 * Prepare the bound of one sweep's joint and strain.
 * Parameter props: The fixed joint and strain terms.
 * Returns: The engine's bound reader: given a branch's upper-arm rotation by
 * swivel (degrees) and its poser, the bound of every candidate's strain at
 * a swivel from `low` to `high` degrees.
 */
export function prepareHumanBendBound(
  props: IHumanBendBoundProps,
): NonNullable<
  AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]
> {
  const halves: IHumanBendStrainHalves =
    humanBendStrainHalvesOf(props.range);
  const unmade: | ((
      upper: (swivel: number) => IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ) => (low: number, high: number) => number)
  | null =
    props.hand === undefined
      ? null
      : prepareHumanBendUnmadeBound(props.hand);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
    posed: Parameters<
      NonNullable<
        AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]
      >
    >[1],
  ): ((low: number, high: number) => number) => {
    const shoulder: (low: number, high: number) => number = shoulderOf(
      props,
      halves,
      upper,
    );
    if (props.hand === undefined) return shoulder;
    const excess: ((low: number, high: number) => number) | null =
      unmade === null ? null : unmade(upper, posed(0).lower);
    // Where the turn is certified unmade on the whole arc, the strain is
    // `UNMADE` plus an excess at least the certified one; elsewhere it is
    // at least the shoulder's share or `UNMADE`, whichever is less.
    return (low: number, high: number): number => {
      const left: number = excess === null ? 0 : excess(low, high);
      return left > 0
        ? HUMAN_BEND_STRAIN_UNMADE + left
        : Math.min(shoulder(low, high), HUMAN_BEND_STRAIN_UNMADE);
    };
  };
}

/*
 * The shoulder's share bounded over a branch's arcs, or 0 where it is not
 * certified.
 */
function shoulderOf(
  props: IHumanBendBoundProps,
  halves: IHumanBendStrainHalves,
  upper: (swivel: number) => IAutoMovieQuaternion,
): (low: number, high: number) => number {
  const readings: Record<
    AutoMovieEngineSwivelJointReadings.Axis,
    AutoMovieEngineSwivelJointReadings.IRead
  > = AutoMovieEngineSwivelJointReadings.of(props.basis, upper);
  if (!premised(props.basis, upper, readings)) return NONE;
  return (low: number, high: number): number => {
    let sum: number = 0;
    for (let i: number = 0; i < 3; ++i) {
      const axis: AutoMovieEngineSwivelJointReadings.Axis =
        AutoMovieEngineSwivelJointReadings.AXES[i]!;
      const read: AutoMovieEngineSwivelJointReadings.IRead = readings[axis];
      const enclosed: IHumanBendEnclosureInterval | null =
        read.type === "middle"
          ? humanBendEnclosureMiddle(read.sine, low, high)
          : humanBendEnclosureOuter(
              read.y,
              read.x,
              read.turn,
              low,
              high,
            );
      if (enclosed === null) return 0;
      const half: number | null = halves[i]!;
      if (half === null) continue;
      sum += humanBendStrainShare(
        distance(
          props.neutral[axis],
          enclosed,
          read.type === "middle",
          props.frame?.[axis],
        ),
        half,
      );
    }
    return sum;
  };
}

/*
 * The reader of a branch no bound is certified on: the strain's own floor.
 */
function NONE(): number {
  return 0;
}

/*
 * Degrees per radian.
 */
const DEGREES: number = 180 / Math.PI;

/*
 * The least distance, degrees, from a clinical angle to an axis's readings: the
 * principal interval and the alternate chart's (a half turn for an outer angle,
 * the reflection about the right angle for the middle one), lifted through the
 * rest frame, with every full-turn alias.
 */
function distance(
  neutral: number,
  rig: IHumanBendEnclosureInterval,
  middle: boolean,
  frame: IAutoMovieAxisFrame | undefined,
): number {
  const alternate: IHumanBendEnclosureInterval = middle
    ? [180 - rig[1], 180 - rig[0]]
    : [rig[0] + 180, rig[1] + 180];
  return Math.min(
    humanBendEnclosureCircular(neutral, lifted(rig, frame)),
    humanBendEnclosureCircular(
      neutral,
      lifted(alternate, frame),
    ),
  );
}

/*
 * A rest-relative interval as clinical degrees, `sign · rig + neutral`,
 * ordered.
 */
function lifted(
  rig: IHumanBendEnclosureInterval,
  frame: IAutoMovieAxisFrame | undefined,
): IHumanBendEnclosureInterval {
  if (frame === undefined) return rig;
  const ends: IHumanBendEnclosureInterval = [
    frame.sign * rig[0] + frame.neutral,
    frame.sign * rig[1] + frame.neutral,
  ];
  return [Math.min(ends[0], ends[1]), Math.max(ends[0], ends[1])];
}

/*
 * Whether the branch's rotation is the premised sinusoid: the fitted readings
 * give the decomposition's own principal angles at two more swivels, within a
 * hundredth of the slack, wherever both are away from gimbal lock.
 */
function premised(
  basis: IAutoMovieJointAxes,
  upper: (swivel: number) => IAutoMovieQuaternion,
  readings: Record<
    AutoMovieEngineSwivelJointReadings.Axis,
    AutoMovieEngineSwivelJointReadings.IRead
  >,
): boolean {
  for (const swivel of [45, 225]) {
    const actual: IAutoMovieResolvedJointAngles =
      AutoMovieEngineKinematicsJointRotation.decomposeJointRotationOnBasis(
        upper(swivel),
        basis,
      );
    for (const axis of AutoMovieEngineSwivelJointReadings.AXES) {
      const read: AutoMovieEngineSwivelJointReadings.IRead = readings[axis];
      let fitted: number;
      if (read.type === "middle") {
        const s: number = humanBendEnclosureAt(
          read.sine,
          swivel,
        );
        if (Math.abs(s) > 1 - HUMAN_BEND_ENCLOSURE_FLOOR)
          return false;
        fitted = Math.asin(s) * DEGREES;
      } else {
        const x: number = humanBendEnclosureAt(read.x, swivel);
        const y: number = humanBendEnclosureAt(read.y, swivel);
        if (Math.hypot(x, y) < HUMAN_BEND_ENCLOSURE_FLOOR)
          return false;
        fitted = read.turn * Math.atan2(y, x) * DEGREES;
      }
      const gap: number = Math.abs(
        AutoMovieEngineMath.wrapDegrees(fitted - actual[axis]),
      );
      if (gap > HUMAN_BEND_ENCLOSURE_SLACK / 100) return false;
    }
  }
  return true;
}
