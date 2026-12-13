import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWalkSwingSeams } from "../body-kinematics/prepareWalkSwingSeams";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { SIDES } from "../reference-frames/SIDES";
import { prepareHumanTrunkPoseIncline } from "../trunk-pose/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import type { IWalkStepFootFlight } from "../walk-step-schedule/IWalkStepFootFlight";
import type { IWalkLocomoteSwingsSwing } from "../walking-terrain/IWalkLocomoteSwingsSwing";
import type { prepareWalkLocomoteSolve } from "../walking-terrain/prepareWalkLocomoteSolve";
import type { IWalkLocomoteSwingPlaces } from "./IWalkLocomoteSwingPlaces";
import type { IWalkPostureSettled } from "./IWalkPostureSettled";
import type { PrepareWalkPostureLegGoal as ILeg } from "./PrepareWalkPostureLegGoal";
import type { PrepareWalkPosturePrepare as PreparePosture } from "./PrepareWalkPosturePrepare";
import type { PrepareWalkPostureRead as ReadPosture } from "./PrepareWalkPostureRead";
import { WALK_POSTURE_PELVIS } from "./WALK_POSTURE_PELVIS";
import { prepareWalkPostureLeg as prepareLeg } from "./prepareWalkPostureLeg";
import { standAbduction } from "./standAbduction";

/**
 * Prepare one stepping take's standing alignment and assemble its posture
 * before arm carriage, writing only requested leg goals.
 * @param body The take's fixed body.
 * @param gait Its trunk lean and arm geometry.
 * @param arms The authored and manner-scaled arm swing multiplier.
 * @param elbows The authored added shoulder abduction, degrees.
 * @param steps The take's fixed step clock and phase readers.
 * @param tilt The gait inclination with the tilt carried from entry.
 * @param solve The take's same-second pelvis/foot solve, sharing the phase and
 * amount this reader already evaluated at that exact second.
 * @param swings The scheduled transitions between stance and flight.
 * @returns A clamped action-second reader; omitted leg/channel demand writes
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
  entryElbows?: {
    readonly left: number;
    readonly right: number;
    readonly progress: (t: number) => number;
  },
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
      legs: readonly AutoMovieHumanSide[] = SIDES,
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
            -hips[2],
          ],
        };
        if (swinging) {
        // The arms hang their standing clearance out from the body plus the
        // pelvis's tilt: the trunk tilts with the pelvis while the planted feet
        // hold the legs, so a stance thigh swings out toward the hanging hand by
        // up to that angle about its hip. The tilt, the authored abduction and
        // the gait's elbow come in and go with the gait, so a walk leaves and
        // joins the relaxed standing arms.
          // Open shoulder clearance ahead of elbow flexion and arm swing so
          // incoming upper-body cuts clear the torso as the run begins while
          // keeping C2 continuity at both stationary ends (`amount = 0`).
          const clear: number = 1 - (1 - amount) ** 24;
          const held: number =
            abduction + (WALK_POSTURE_PELVIS + elbows) * clear;
          const settledEntry: number =
            entryElbows === undefined ? 1 : entryElbows.progress(t);
          const leftBase: number =
            entryElbows === undefined
              ? bent
              : entryElbows.left + (bent - entryElbows.left) * settledEntry;
          const rightBase: number =
            entryElbows === undefined
              ? bent
              : entryElbows.right + (bent - entryElbows.right) * settledEntry;
          const leftElbow: number = leftBase + (gait.arms.elbow - leftBase) * amount;
          const rightElbow: number = rightBase + (gait.arms.elbow - rightBase) * amount;
          joints.leftUpperArm = [-shoulder * swing, held, 0];
          joints.rightUpperArm = [shoulder * swing, held, 0];
          joints.leftLowerArm = [leftElbow - swung * swing, 0, 0];
          joints.rightLowerArm = [rightElbow + swung * swing, 0, 0];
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
          let outward: number = 0;
          if (flight !== undefined && flight.on > flight.off) {
            const u: number = Math.min(
              1,
              Math.max(0, (t - flight.off) / (flight.on - flight.off)),
            );
            // Gently open the swinging knee plane across mid-swing so the
            // medial thighs clear each other while keeping authored step
            // width and foot placements unchanged.
            outward = (left ? 10 : -10) * Math.sin(Math.PI * u) ** 2;
          }
          const goal: IAutoMovieHumanLimbGoal = (left ? leftLeg : rightLeg)(
            settled,
            left ? reached.left : reached.right,
            outward,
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
