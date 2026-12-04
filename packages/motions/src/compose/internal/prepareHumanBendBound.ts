import {
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMath,
  AutoMovieEngineSwivelJointReadings,
  type AutoMovieEngineKinematicsTypes,
} from "@automovie/engine";
import type {
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import { HUMAN_BEND_ENCLOSURE_FLOOR } from "../../internal/bend-enclosure/HUMAN_BEND_ENCLOSURE_FLOOR";
import { HUMAN_BEND_ENCLOSURE_SLACK } from "../../internal/bend-enclosure/HUMAN_BEND_ENCLOSURE_SLACK";
import { HUMAN_BEND_STRAIN_UNMADE } from "../../internal/bend-strain/HUMAN_BEND_STRAIN_UNMADE";
import type { IHumanBendBoundProps } from "./IHumanBendBoundProps";
import type { IHumanBendEnclosureInterval } from "../../internal/bend-enclosure/IHumanBendEnclosureInterval";
import type { IHumanBendStrainHalves } from "../../internal/bend-strain/IHumanBendStrainHalves";
import { humanBendStrainHalvesOf } from "../../internal/bend-strain/humanBendStrainHalvesOf";
import { humanBendStrainShare } from "../../internal/bend-strain/humanBendStrainShare";
import { prepareHumanBendEnclosureAt } from "../../internal/bend-enclosure/prepareHumanBendEnclosureAt";
import { prepareHumanBendEnclosureCircular } from "../../internal/bend-enclosure/prepareHumanBendEnclosureCircular";
import { prepareHumanBendEnclosureMiddle } from "../../internal/bend-enclosure/prepareHumanBendEnclosureMiddle";
import { prepareHumanBendEnclosureOuter } from "../../internal/bend-enclosure/prepareHumanBendEnclosureOuter";
import { prepareHumanBendUnmadeBound } from "./prepareHumanBendUnmadeBound";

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
  const shouldered: (
    upper: (swivel: number) => IAutoMovieQuaternion,
  ) => (low: number, high: number) => number = prepareShoulder(props);
  if (props.hand === undefined)
    return (
      upper: (swivel: number) => IAutoMovieQuaternion,
    ): ((low: number, high: number) => number) => shouldered(upper);
  const unmade: | ((
      upper: (swivel: number) => IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ) => (low: number, high: number) => number)
  | null = prepareHumanBendUnmadeBound(props.hand);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
    posed: Parameters<
      NonNullable<
        AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps["bound"]
      >
    >[1],
  ): ((low: number, high: number) => number) => {
    const shoulder: (low: number, high: number) => number = shouldered(upper);
    // Where the turn is certified unmade on the whole arc, the strain is
    // `UNMADE` plus an excess at least the certified one; elsewhere it is
    // at least the shoulder's share or `UNMADE`, whichever is less.
    if (unmade === null)
      return (low: number, high: number): number =>
        Math.min(shoulder(low, high), HUMAN_BEND_STRAIN_UNMADE);
    const excess: (low: number, high: number) => number = unmade(
      upper,
      posed(0).lower,
    );
    return (low: number, high: number): number => {
      const left: number = excess(low, high);
      return left > 0
        ? HUMAN_BEND_STRAIN_UNMADE + left
        : Math.min(shoulder(low, high), HUMAN_BEND_STRAIN_UNMADE);
    };
  };
}

/*
 * Prepare the shoulder's share bounded over a branch's arcs, or 0 where it is
 * not certified.
 */
function prepareShoulder(
  props: IHumanBendBoundProps,
): (
  upper: (swivel: number) => IAutoMovieQuaternion,
) => (low: number, high: number) => number {
  const [flexion, abduction, twist]: IHumanBendStrainHalves =
    humanBendStrainHalvesOf(props.range);
  const { basis, neutral, frame } = props;
  const premised: IPremised = preparePremised(basis);
  const readingsOf: ReturnType<typeof AutoMovieEngineSwivelJointReadings.prepareOf> =
    AutoMovieEngineSwivelJointReadings.prepareOf(basis);
  const flexed: ITerm = prepareTerm(neutral.flexion, frame?.flexion, flexion);
  const abducted: ITerm = prepareTerm(
    neutral.abduction,
    frame?.abduction,
    abduction,
  );
  const twisted: ITerm = prepareTerm(neutral.twist, frame?.twist, twist);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
  ): ((low: number, high: number) => number) => {
    const readings: IReadings = readingsOf(upper);
    if (!premised(upper, readings)) return NONE;
    const flex: IArc = flexed(readings.flexion);
    const abduct: IArc = abducted(readings.abduction);
    const turn: IArc = twisted(readings.twist);
    return (low: number, high: number): number => {
      const a: number | null = flex(low, high);
      if (a === null) return 0;
      const b: number | null = abduct(low, high);
      if (b === null) return 0;
      const c: number | null = turn(low, high);
      return c === null ? 0 : a + b + c;
    };
  };
}

/* A joint's three axes as they read from the swivel. */
type IReadings = Record<
  AutoMovieEngineSwivelJointReadings.Axis,
  AutoMovieEngineSwivelJointReadings.IRead
>;

/* A branch's premise, from its rotation and its readings. */
type IPremised = (
  upper: (swivel: number) => IAutoMovieQuaternion,
  readings: IReadings,
) => boolean;

/* An axis's least share over an arc, or null where it is not certified. */
type IArc = (low: number, high: number) => number | null;

/* An axis's share, from the branch's reading of it. */
type ITerm = (read: AutoMovieEngineSwivelJointReadings.IRead) => IArc;

/*
 * Prepare one axis's share of the strain: the least over an arc, 0 for an axis
 * that does not move.
 */
function prepareTerm(
  neutral: number,
  frame: IAutoMovieAxisFrame | undefined,
  half: number | null,
): ITerm {
  const distance: (rig: IHumanBendEnclosureInterval, middle: boolean) => number =
    prepareDistance(neutral, frame);
  return (read: AutoMovieEngineSwivelJointReadings.IRead): IArc => {
    const middle: boolean = read.type === "middle";
    const enclose: (
      low: number,
      high: number,
    ) => IHumanBendEnclosureInterval | null =
      read.type === "middle"
        ? prepareHumanBendEnclosureMiddle(read.sine)
        : prepareHumanBendEnclosureOuter(read.y, read.x, read.turn);
    return (low: number, high: number): number | null => {
      const enclosed: IHumanBendEnclosureInterval | null = enclose(low, high);
      return enclosed === null
        ? null
        : half === null
          ? 0
          : humanBendStrainShare(distance(enclosed, middle), half);
    };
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
 * Prepare the least distance, degrees, from a clinical angle to an axis's
 * readings: the principal interval and the alternate chart's (a half turn for
 * an outer angle, the reflection about the right angle for the middle one),
 * lifted through the rest frame, with every full-turn alias.
 */
function prepareDistance(
  neutral: number,
  frame: IAutoMovieAxisFrame | undefined,
): (rig: IHumanBendEnclosureInterval, middle: boolean) => number {
  const lifted: ILifted = prepareLifted(frame);
  return (rig: IHumanBendEnclosureInterval, middle: boolean): number => {
    const alternate: IHumanBendEnclosureInterval = middle
      ? [180 - rig[1], 180 - rig[0]]
      : [rig[0] + 180, rig[1] + 180];
    return Math.min(
      prepareHumanBendEnclosureCircular(lifted(rig))(neutral),
      prepareHumanBendEnclosureCircular(lifted(alternate))(neutral),
    );
  };
}

/* A rest-relative interval as clinical degrees. */
type ILifted = (rig: IHumanBendEnclosureInterval) => IHumanBendEnclosureInterval;

/*
 * Prepare a rest-relative interval as clinical degrees, `sign · rig + neutral`,
 * ordered.
 */
function prepareLifted(frame: IAutoMovieAxisFrame | undefined): ILifted {
  if (frame === undefined)
    return (rig: IHumanBendEnclosureInterval): IHumanBendEnclosureInterval =>
      rig;
  const { sign, neutral } = frame;
  return (rig: IHumanBendEnclosureInterval): IHumanBendEnclosureInterval => {
    const first: number = sign * rig[0] + neutral;
    const second: number = sign * rig[1] + neutral;
    return [Math.min(first, second), Math.max(first, second)];
  };
}

/*
 * Prepare whether a branch's rotation is the premised sinusoid: the fitted
 * readings give the decomposition's own principal angles at two more swivels,
 * within a hundredth of the slack, wherever both are away from gimbal lock.
 */
function preparePremised(basis: IAutoMovieJointAxes): IPremised {
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(basis);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
    readings: IReadings,
  ): boolean => {
    for (const swivel of [45, 225]) {
      const actual: IAutoMovieResolvedJointAngles = decompose(upper(swivel));
      if (
        !agrees(readings.flexion, swivel, actual.flexion) ||
        !agrees(readings.abduction, swivel, actual.abduction) ||
        !agrees(readings.twist, swivel, actual.twist)
      )
        return false;
    }
    return true;
  };
}

/*
 * Whether an axis's fitted reading gives the decomposition's angle at a swivel.
 */
function agrees(
  read: AutoMovieEngineSwivelJointReadings.IRead,
  swivel: number,
  actual: number,
): boolean {
  let fitted: number;
  if (read.type === "middle") {
    const s: number = prepareHumanBendEnclosureAt(read.sine)(swivel);
    if (Math.abs(s) > 1 - HUMAN_BEND_ENCLOSURE_FLOOR) return false;
    fitted = Math.asin(s) * DEGREES;
  } else {
    const x: number = prepareHumanBendEnclosureAt(read.x)(swivel);
    const y: number = prepareHumanBendEnclosureAt(read.y)(swivel);
    if (Math.hypot(x, y) < HUMAN_BEND_ENCLOSURE_FLOOR) return false;
    fitted = read.turn * Math.atan2(y, x) * DEGREES;
  }
  const gap: number = Math.abs(
    AutoMovieEngineMath.wrapDegrees(fitted - actual),
  );
  return !(gap > HUMAN_BEND_ENCLOSURE_SLACK / 100);
}
