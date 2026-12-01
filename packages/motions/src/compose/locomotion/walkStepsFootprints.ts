import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { WalkPath } from "./WalkPath";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { prepareHumanFootAt } from "../../posture/internal/prepareHumanFootAt";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { walkHeadingAround } from "./walkHeading";
import { walkHeadingSeparated } from "./walkHeading";
import { walkHeadingLeaned } from "./walkHeading";
import { WALK_HEADING_ROLL } from "./walkHeading";
import type { IWalkStepFootStep } from "./walkStepFoot";
import type { IWalkHeadingSeparated } from "./walkHeading";
import type { IWalkStrideFlight } from "./walkStride";
import { WALK_FOOT_STANCE_WALKING_SWING } from "./walkFootStance";
import { WALK_STEP_FOOT_PUSH } from "./walkStepFoot";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";

/*
 * A walk's footprints (`walkSteps.plan`): each footfall's side, heel strike,
 * toe-off and flat footprint along the path, turned toward its asked heading,
 * kept apart from the other foot and leaned no further than the ankle holds,
 * with the pelvis's heading at each heel strike midway between the two feet it
 * stands on, read from the plan's body, path, timing, headings and widths.
 * Parameter scope: What the plan lays its footprints from.
 * Returns: The footfalls, the heading knots and the in-place heel strikes.
 */
export function walkStepsFootprints(
  scope: IWalkStepsFootprintsScope,
): IWalkStepsFootprintsFootprints {
  const {
    m,
    body,
    path,
    facing,
    inPlace,
    airborne,
    doubleFlight,
    landing,
    yaw0,
    lead,
    n,
    turning,
    extra,
    first,
    swing,
    T,
    half,
    hipWidth,
    rest,
    place,
    progress,
    along$,
    towardAt,
    entered,
  }: IWalkStepsFootprintsScope = scope;
  // The footprints, and the pelvis's heading at each heel strike: midway
  // between the facings of the two feet it then stands on.
  const leeway: number =
    Math.tan((WALK_HEADING_ROLL * Math.PI) / 180) *
    (m.hipHeight - m.ankleHeight);
  const steps: IWalkStepFootStep[] = [];
  const knots: IHeading[] = [{ seconds: 0, yaw: yaw0 }];
  let faced: number = yaw0;
  const lastOf: Partial<Record<AutoMovieHumanSide, IWalkHeadingSeparated>> =
    {};
  // The heel strikes of the footfalls taken in place at the arrival.
  const turnedAt: number[] = [];
  // The heel strikes of a flight gait's footfalls taken in place, the opening
  // turn's and the arrival's: stepped as a walk steps them, with a walking
  // swing, so the body never flies over a foot it is turning on.
  const walked: number[] = [];
  for (let j: number = 1; j <= n + 1; j++) {
    const side: AutoMovieHumanSide =
      j % 2 === 1 ? lead : lead === "left" ? "right" : "left";
    const heelStrike: number = first + swing + (j - 1) * T;
    const toeOut: number = side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT;
    const distance: number = place(j);
    const along: number = facing === undefined ? 0 : along$(distance);
    // Going aside, the feet keep their rest separation and never cross.
    const aside: number =
      facing === undefined
        ? 0
        : Math.sin(((along - towardAt(j)) * Math.PI) / 180) ** 2;
    // An arrival's footfalls taken in place are a turn in place's (below).
    const arriving: boolean = extra > 0 && j > n - extra;
    const lateral: number =
      (side === "left" ? 1 : -1) *
      (inPlace || j >= n || j <= turning || arriving
        ? rest(side)
        : half + (rest(side) - half) * aside);
    const toward: number = towardAt(j);
    const inherited: IWalkStrideFlight["landing"] =
      j === 1 ? landing : undefined;
    // A walk facing off its way closes a foot up rather than cross it, the closing pair's first footprint
    // too (the other foot's last still stands), and so do an arrival's step turns (below).
    // A travelling walk's opening steps that turn it about in place step round the foot it entered with
    // until that foot has stepped: laid across the new facing from the path alone, a foot turned a quarter
    // of a turn landed with its heel against the standing foot.
    const opens: boolean = !inPlace && j <= turning;
    const standing: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const other: IWalkHeadingSeparated | undefined =
      lastOf[standing] ??
      (opens
        ? { point: entered[standing].ankle, lateral: rest(standing) }
        : undefined);
    const flat: IAutoMovieVector3 = humanFramePoint(
      { origin: path.at(distance), yaw: toward },
      { x: lateral, y: m.ankleHeight, z: 0 },
    );
    // An arrival's footfalls taken in place are a turn in place's: each lies
    // its rest separation across its own facing from the arrival point, as a
    // turn in place lays them (the travelling gait's narrower step width
    // brushed the thighs together as the feet turned), kept on its own side
    // of the standing foot (`walkHeading.separated`), so the feet stay under
    // the pelvis the stop left there. Laid round the standing foot instead,
    // the support walked out from under the pelvis, 12 cm by the second step
    // turn of an 83 degree arrival, and the legs slanted into each other.
    const laid: IAutoMovieVector3 =
      opens && other !== undefined
        ? walkHeadingAround(other, toward, side, lateral, flat.y)
        : flat;
    const authored: IAutoMovieVector3 =
      (facing === undefined || j > n) && !arriving
        ? laid
        : walkHeadingSeparated(laid, other, toward, side, lateral);
    if (arriving && !turnedAt.includes(heelStrike)) turnedAt.push(heelStrike);
    const walking: boolean =
      swing > T &&
      !inPlace &&
      !doubleFlight &&
      !(j === 1 && side === airborne) &&
      (opens || arriving);
    if (walking && !walked.includes(heelStrike)) walked.push(heelStrike);
    // It swings as a walk does, with double support, once the stance it
    // leaves no longer runs: the opening's own, the braking footfall that
    // reached the arrival, or a step in place; a foot leaving a stance the
    // body still runs over keeps the run's toe-off.
    const walkingSwing: boolean =
      walking && (j <= 2 || opens || j - 2 >= n - extra);
    // A footprint the pelvis leaves behind leans its leg no further than
    // the ankle holds when the foot lifts, at the toe-off two footfalls on,
    // the hip then being furthest past it and the pelvis facing between
    // this footprint and the next; a hip behind a foot walking a way it
    // does not face leans the leg the other way.
    const footHeading: number =
      inherited !== undefined
        ? humanFootHeading(inherited.placement.rotation)
        : !inPlace && j < n
          ? walkHeadingLeaned(
              toward + toeOut,
              authored,
              humanFramePoint(
                {
                  origin: path.at(progress(first + (j + 1) * T)),
                  yaw: (toward + towardAt(j + 1)) / 2,
                },
                {
                  x: (side === "left" ? 1 : -1) * hipWidth[side],
                  y: 0,
                  z: 0,
                },
              ),
              leeway,
              facing !== undefined,
            )
          : toward + toeOut;
    const socket: "heel" | "mtp" =
      inherited === undefined ||
      humanFootPitch(inherited.placement.rotation) >= 0
        ? "heel"
        : "mtp";
    const contact: IAutoMovieVector3 | undefined =
      inherited === undefined
        ? undefined
        : AutoMovieEngineVector3.add(
            inherited.placement.ankle,
            AutoMovieEngineQuaternion.rotateVector(
              inherited.placement.rotation,
              inherited.contact ?? humanFootOffset(body, side, socket),
            ),
          );
    const point: IAutoMovieVector3 =
      contact === undefined
        ? authored
        : prepareHumanFootAt(body, side, socket, footHeading, 0)(contact)
            .ankle;
    lastOf[side] = { point, lateral };
    steps.push({
      side,
      heelStrike,
      toeOff:
        (doubleFlight && j <= 2) || (j === 1 && side === airborne)
          ? 0
          : heelStrike -
            (walkingSwing
              ? Math.min(swing, WALK_FOOT_STANCE_WALKING_SWING * T)
              : swing),
      flat: { ankle: point, rotation: HumanFootRotation(footHeading, 0) },
      heading: footHeading,
      push: -WALK_STEP_FOOT_PUSH,
      ...(inherited === undefined || contact === undefined
        ? {}
        : {
            inherited: { ...inherited, anchor: contact, socket },
          }),
      ...(arriving ? { inPlace: true } : {}),
      // Going more than 120 degrees from its facing, a foot steps backward.
      ...(facing !== undefined &&
      Math.cos(((along - toward) * Math.PI) / 180) < -0.5
        ? { backward: true }
        : {}),
    });
    knots.push({
      seconds: heelStrike,
      yaw: (faced + footHeading - toeOut) / 2,
    });
    faced = footHeading - toeOut;
  }

  return { steps, knots, turnedAt, walked };
}

/*
 * What a walk's footprints read and what they are.
 */

/*
 * What a walk plan lays its footprints from.
 */
export interface IWalkStepsFootprintsScope {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The body's measure.
   */
  m: IAutoMovieMotionHumanBody["measure"];

  /*
   * The walk's path on the floor.
   */
  path: WalkPath;

  /*
   * What the walk faces; its way when absent.
   */
  facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined;

  /*
   * Whether the walk turns in place.
   */
  inPlace: boolean;

  /*
   * The foot entered in the air while the other stands, if any.
   */
  airborne: AutoMovieHumanSide | undefined;

  /*
   * Both feet were airborne at an outgoing running cut.
   */
  doubleFlight: boolean;

  /*
   * The outgoing flight's first ground plant when its exact frame is
   * available.
   */
  landing: IWalkStrideFlight["landing"];

  /*
   * The entered heading, degrees.
   */
  yaw0: number;

  /*
   * The foot that takes the first step.
   */
  lead: AutoMovieHumanSide;

  /*
   * The footfalls before the closing one.
   */
  n: number;

  /*
   * The opening steps taken before forward travel.
   */
  turning: number;

  /*
   * The footfalls added in place at the arrival.
   */
  extra: number;

  /*
   * The first toe-off, seconds.
   */
  first: number;

  /*
   * The swing, seconds.
   */
  swing: number;

  /*
   * The step period, seconds.
   */
  T: number;

  /*
   * Half the gait's step width, metres.
   */
  half: number;

  /*
   * Each hip's lateral offset from the midline at rest, metres.
   */
  hipWidth: Record<AutoMovieHumanSide, number>;

  /*
   * A foot's rest separation from the midline.
   * Parameter side: The foot.
   * Returns: The separation, metres.
   */
  rest: (side: AutoMovieHumanSide) => number;

  /*
   * A footfall's distance along the path.
   * Parameter j: The footfall, from 1.
   * Returns: The distance, metres.
   */
  place: (j: number) => number;

  /*
   * The pelvis's distance along the path at a second.
   * Parameter t: Action seconds.
   * Returns: The distance, metres.
   */
  progress: (t: number) => number;

  /*
   * The path's heading at a distance, nearest the starting heading.
   * Parameter s: The distance, metres.
   * Returns: The heading, degrees.
   */
  along$: (s: number) => number;

  /*
   * A footfall's asked heading.
   * Parameter j: The footfall, from 1.
   * Returns: The heading, degrees.
   */
  towardAt: (j: number) => number;

  /*
   * Each foot as the walk enters, flat on the floor.
   */
  entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
}

/*
 * The footfalls and the pelvis's heading knots.
 */
export interface IWalkStepsFootprintsFootprints {
  /*
   * The footfalls.
   */
  steps: IWalkStepFootStep[];

  /*
   * The pelvis's heading knots.
   */
  knots: IWalkStepsFootprintsHeading[];

  /*
   * The heel strikes of the footfalls taken in place at the arrival.
   */
  turnedAt: number[];

  /*
   * The heel strikes of a flight gait's footfalls taken in place, stepped
   * with a walking swing.
   */
  walked: number[];
}
/*
 * Heading knots of the turn, in action seconds and unwrapped degrees.
 */
export interface IWalkStepsFootprintsHeading {
  /*
   * Action seconds.
   */
  seconds: number;

  /*
   * Pelvis heading in degrees.
   */
  yaw: number;
}

/*
 * A heading knot of the turn (`walkStepsFootprints.IHeading`).
 */
type IHeading = IWalkStepsFootprintsHeading;
