import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWalkSwingSeams } from "./prepareWalkSwingSeams";
import { standAbduction } from "./stand";
import { prepareHumanTrunkPosePivot } from "../internal/humanTrunkPosePivot";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareHumanTrunkPoseIncline } from "../internal/humanTrunkPoseIncline";
import type {
  IWalkLocomoteSwingPlaces,
  IWalkLocomoteSwingsSwing,
} from "./walkLocomoteSwings";
import type { IWalkStepFootFlight, IWalkStepFootScheduled } from "./walkStepFoot";
import type { prepareWalkLocomoteSolve } from "./walkLocomoteSolve";
import { WALK_REACH_SIDES } from "./walkReach";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkFootEnd } from "./walkFoot";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Prepare one stepping take's standing alignment and assemble its posture
 * before arm carriage, writing only requested leg goals.
 * Parameter body: The take's fixed body.
 * Parameter gait: Its trunk lean and arm geometry.
 * Parameter arms: The authored and manner-scaled arm swing multiplier.
 * Parameter elbows: The authored added shoulder abduction, degrees.
 * Parameter steps: The take's fixed step clock and phase readers.
 * Parameter tilt: The gait inclination with the tilt carried from entry.
 * Parameter solve: The take's same-second pelvis/foot solve, sharing the phase and
 * amount this reader already evaluated at that exact second.
 * Parameter swings: The scheduled transitions between stance and flight.
 * Returns: A clamped action-second reader; omitted leg/channel demand writes
 * the complete posture.
 */
export function prepareWalkPosture(
  body: IAutoMovieMotionHumanBody,
  gait: IAutoMovieMotionHumanWalkGait,
  arms: number,
  elbows: number,
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
  tilt: (t: number, forward: number) => IAutoMovieMotionHumanLean.IAngles,
  solve: ReturnType<typeof prepareWalkLocomoteSolve>,
  swings: readonly IWalkLocomoteSwingsSwing[],
  places: IWalkLocomoteSwingPlaces,
): PreparePosture {
  const upright: IAutoMovieMotionHumanStandUpright.IAlignment = body.upright;
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = body.relaxed;
  const abduction: number = standAbduction(body);
  const leftShape: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    "left",
    "relaxed",
  );
  const rightShape: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    "right",
    "relaxed",
  );
  const bent: number = relaxed.leftLowerArm![0];
  const shoulder: number = gait.arms.shoulder * arms;
  const swung: number = gait.arms.swing * arms;
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(body);
  const leftLeg: ILeg = prepareLeg(
    body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!,
  );
  const rightLeg: ILeg = prepareLeg(
    body.rest[AutoMovieEngineBoneIndex.rightLowerLeg]!,
  );
  function prepareRead(
    adjust?: ReturnType<typeof prepareWalkSwingSeams>,
  ): PreparePosture {
    return (
      legs: readonly AutoMovieHumanSide[] = WALK_REACH_SIDES,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): ReadPosture => {
      const swinging: boolean =
        channels === undefined ||
        channels.includes("leftArm") ||
        channels.includes("rightArm");
      const shapesLeft: boolean = channels?.includes("leftHand") === true;
      const shapesRight: boolean = channels?.includes("rightHand") === true;
      const settle: ReturnType<typeof solve> = solve(legs);
      return (time: number, film?: number): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(steps.end, Math.max(0, time));
        const phase: number = steps.phase(t);
        const amount: number = steps.amount(t);
        const swing: number = Math.sin(2 * Math.PI * phase) * amount;
        const { feet, hips, settled, reached }: IWalkPostureSettled = settle(
          t,
          phase,
          amount,
          film,
        );
        const root: IAutoMovieVector3 = settled.root;
        const yaw: number = settled.yaw;

        // The inclination grows and fades with the gait, leaving and joining
        // upright standing while its pelvis share turns about the fixed hips.
        const inclined: IAutoMovieMotionHumanTrunk.IInclineResult = incline(
          upright.joints,
          gait.lean * amount,
        );
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...(swinging ? relaxed : {}),
          ...inclined.joints,
          hips,
          leftToes: [reached.left.toes, 0, 0],
          rightToes: [reached.right.toes, 0, 0],
          chest: [
            inclined.joints.chest?.[0] ?? 0,
            0,
            -WALK_POSTURE_PELVIS * swing,
          ],
      };
      if (swinging) {
        // The arms hang their standing clearance out from the body plus the
        // pelvis's tilt: the trunk tilts with the pelvis while the planted feet
        // hold the legs, so a stance thigh swings out toward the hanging hand by
        // up to that angle about its hip. The tilt, the authored abduction and
        // the gait's elbow come in and go with the gait, so a walk leaves and
        // joins the relaxed standing arms.
        const held: number =
          abduction + (WALK_POSTURE_PELVIS + elbows) * amount;
        const elbow: number = bent + (gait.arms.elbow - bent) * amount;
        joints.leftUpperArm = [-shoulder * swing, held, 0];
        joints.rightUpperArm = [shoulder * swing, held, 0];
        joints.leftLowerArm = [elbow - swung * swing, 0, 0];
        joints.rightLowerArm = [elbow + swung * swing, 0, 0];
      } else {
        if (shapesLeft) Object.assign(joints, leftShape);
        if (shapesRight) Object.assign(joints, rightShape);
      }
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      let worn: IAutoMovieMotionHumanPosture["joints"] = joints;
      for (const side of legs) {
        const left: boolean = side === "left";
        const flight: IWalkStepFootFlight | undefined = (
          left ? feet.left : feet.right
        ).swing;
        const goal: IAutoMovieHumanLimbGoal = (left ? leftLeg : rightLeg)(
          settled,
          left ? reached.left : reached.right,
        );
        const worked: ReturnType<ReturnType<typeof prepareWalkSwingSeams>> =
          flight !== undefined && adjust !== undefined
            ? adjust(side, flight, goal, worn)
            : { goal, joints: worn };
        worn = worked.joints;
        if (left) limbs.leftLeg = worked.goal;
        else limbs.rightLeg = worked.goal;
      }
      return pivot(
        { root, yaw, pitch: 0, roll: 0, joints: worn, limbs },
        tilt(t, inclined.pitch),
      );
      };
    };
  }
  const bare: PreparePosture = prepareRead();
  const left: ReadPosture = bare(["left"], ["leftLeg"]);
  const right: ReadPosture = bare(["right"], ["rightLeg"]);
  return swings.length === 0
    ? bare
    : prepareRead(
        prepareWalkSwingSeams(
          body,
          swings,
          places,
          (
            side: AutoMovieHumanSide,
            t: number,
          ): IAutoMovieMotionHumanPosture =>
            (side === "left" ? left : right)(t),
        ),
      );
}

/*
 * A stepping take's posture at a second, for the legs and the channels asked.
 */
type PreparePosture = (
  legs?: readonly AutoMovieHumanSide[],
  channels?: readonly AutoMovieMotionHumanChannel[],
) => ReadPosture;

type ReadPosture = (t: number, film?: number) => IAutoMovieMotionHumanPosture;

/*
 * A leg's goal at its foot as reached.
 */
type ILeg = (
  settled: Pick<IWalkReachGround, "root" | "yaw">,
  foot: IWalkPostureReached,
) => IAutoMovieHumanLimbGoal;

/*
 * A leg's goals, its knee's rest given in the body's frame.
 */
function prepareLeg(rest: IAutoMovieVector3): ILeg {
  return (
    { root, yaw }: Pick<IWalkReachGround, "root" | "yaw">,
    foot: IWalkPostureReached,
  ): IAutoMovieHumanLimbGoal => ({
    point: foot.ankle,
    // The foot has no axial joint: its own heading carries the knee's
    // bend hint even when a folded shank pitches it past vertical.
    bend: prepareHumanFramePoint({
      origin: prepareHumanFramePoint({ origin: root, yaw })(rest),
      yaw: humanFootHeading(foot.rotation),
    })({ x: 0, y: 0, z: 1 }),
    rotation: foot.rotation,
    ...(foot.contact === undefined
      ? {}
      : { planted: true, contact: { ...foot.contact } }),
  });
}

/*
 * The record a stepping take's solve hands the posture, and the chest's
 * counter-rotation.
 */

/*
 * The settled feet and pelvis the gait's posture reads at one second.
 */
export interface IWalkPostureSettled {
  /*
   * Each foot as its schedule has it.
   */
  feet: Record<AutoMovieHumanSide, IWalkStepFootScheduled>;

  /*
   * The pelvis joint's clinical angles, degrees.
   */
  hips: readonly [number, number, number];

  /*
   * The pelvis lowered onto its stances.
   */
  settled: IWalkReachGround;

  /*
   * Each foot as reached from the settled pelvis.
   */
  reached: Record<AutoMovieHumanSide, IWalkPostureReached>;
}

/*
 * A foot as reached.
 */
export interface IWalkPostureReached extends IWalkFootEnd {
  /*
   * Its contact point in its own frame; none while it swings.
   */
  contact?: IAutoMovieVector3;
}

/*
 * The pelvis's turn and tilt with the stride, degrees either way (Perry and
 * Burnfield, normal gait kinematics: about 4° each).
 */
export const WALK_POSTURE_PELVIS: number = 4;
