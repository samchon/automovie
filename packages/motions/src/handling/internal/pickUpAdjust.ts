import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_CHEST } from "../../internal/trunk-pose/HUMAN_TRUNK_POSE_CHEST";
import { prepareHumanTrunkResolve } from "../../internal/trunk-pose/prepareHumanTrunkResolve";
import type { pickUpPosture } from "./pickUpPosture";
import { preparePickUpAdjustShoulder } from "../../internal/prop-handling/preparePickUpAdjustShoulder";

/*
 * How a standing reach adapts its body before its arm refuses a grip it still
 * misses (`pickUp`): the trunk turns toward the grip, and then one foot takes
 * one adjustment step toward it. Further than one step is a walk, the
 * composition's own.
 */
export namespace pickUpAdjust {
  /*
   * The frame each foot the entry bears on bears on; absent for one it does not.
   */
  export interface IPlanted {
    leftFoot?: IAutoMovieMotionHumanContactWindow["support"] | undefined;
    rightFoot?: IAutoMovieMotionHumanContactWindow["support"] | undefined;
  }

  /*
   * The longest adjustment step a reach takes, metres for a body of `STATURE`:
   * the median step of healthy adults reaching with a step to a target at 130
   * percent of the arm's length, 423.96 mm (Tomita et al. 2024, Neurorehabil
   * Neural Repair 38:176, Table 3, 13 adults aged 64.7 years); a body's own is
   * scaled by its stature over `STATURE`.
   */
  export const STEP: number = 0.42396;

  /*
   * The healthy control group's mean stature, metres, from Tomita et al.
   * (2024), Table 1.
   */
  export const STATURE: number = 1.714;

  /*
   * The shares of the reach's time at which an adjustment step's foot leaves
   * the floor and lands: 262.51 ms after the hand sets off and 454.62 ms later,
   * of a 993.46 ms reach with a step (Tomita et al. 2024, Tables 2 and 3,
   * medians).
   */
  export const STEPPING: readonly [number, number] = [
    262.51 / 993.46,
    (262.51 + 454.62) / 993.46,
  ];

  /*
   * A stance turned toward a grip its arm still misses: the trunk twists on the
   * pelvis toward the grip, the chest and the lumbar spine sharing the turn
   * (`HUMAN_TRUNK_POSE_CHEST`), as far as their axial rotation allows
   * (AutoMovieEngineDefaultHumanoidRom): the least turn that brings the shoulder within the
   * arm of the wrist's place on the grip, or else the turn that brings it
   * nearest. A person whose hand cannot reach a grip turns toward it first.
   * Parameter context: The action's context.
   * Parameter side: The reaching arm.
   * Parameter grip: Where the wrist must go on the grip, world metres.
   * Parameter stance: The stance to turn: the entry's, or the entry lowered.
   * Returns: The turned stance, its turn growing with the share of the way
   * down.
   * When the range-of-motion table gives the chest or the spine
   * no twist.
   */
  export function turned(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    grip: IAutoMovieVector3,
    stance: pickUpPosture.IStance,
  ): pickUpPosture.IStance {
    function range(bone: TurnedRangeBone): IAutoMovieAngleRange {
      const twist: IAutoMovieAngleRange | null | undefined =
        AutoMovieEngineDefaultHumanoidRom[bone]?.twist;
      if (twist === null || twist === undefined)
        throw new Error(`The range-of-motion table gives the ${bone} no twist`);
      return twist;
    }
    const chestShare: number = HUMAN_TRUNK_POSE_CHEST;
    const spineShare: number = 1 - HUMAN_TRUNK_POSE_CHEST;
    const chestRange: IAutoMovieAngleRange = range("chest");
    const spineRange: IAutoMovieAngleRange = range("spine");
    const chestHeld: number = stance.posture.joints.chest?.[2] ?? 0;
    const spineHeld: number = stance.posture.joints.spine?.[2] ?? 0;
    // The turn either way the two joints allow with what they hold.
    const most: number = Math.min(
      (chestRange.max - chestHeld) / chestShare,
      (spineRange.max - spineHeld) / spineShare,
    );
    const least: number = Math.max(
      (chestRange.min - chestHeld) / chestShare,
      (spineRange.min - spineHeld) / spineShare,
    );
    function twist(
      posture: IAutoMovieMotionHumanPosture,
      degrees: number,
    ): IAutoMovieMotionHumanPosture {
      if (degrees === 0) return posture;
      const chest: readonly [number, number, number] = posture.joints
        .chest ?? [0, 0, 0];
      const spine: readonly [number, number, number] = posture.joints
        .spine ?? [0, 0, 0];
      return {
        ...posture,
        joints: {
          ...posture.joints,
          chest: [chest[0], chest[1], chest[2] + chestShare * degrees],
          spine: [spine[0], spine[1], spine[2] + spineShare * degrees],
        },
      };
    }
    const shoulder: ReturnType<typeof preparePickUpAdjustShoulder> =
      preparePickUpAdjustShoulder(
        side,
        prepareHumanTrunkResolve(context.body, [`${side}UpperArm`]),
      );
    function far(degrees: number): number {
      return AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          grip,
          shoulder(twist(stance.posture, degrees)),
        ),
      );
    }
    const limit: number =
      context.body.measure.upperArm + context.body.measure.forearm;
    // Out from no turn a degree at a time, either way: the first turn that
    // brings the shoulder within the arm is the least, and a turn past it
    // is never read.
    let best: number = 0;
    let nearest: number = far(0);
    for (
      let step: number = 1;
      nearest > limit && step <= Math.max(most, -least);
      step++
    )
      for (const degrees of [step, -step]) {
        if (nearest <= limit) break;
        if (degrees > most || degrees < least) continue;
        const d: number = far(degrees);
        if (d < nearest) {
          nearest = d;
          best = degrees;
        }
      }
    const turn: number = best;
    return {
      posture: twist(stance.posture, turn),
      at: (
        ratio: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture =>
        twist(stance.at(ratio, projection), turn * ratio),
      lower: (
        posture: IAutoMovieMotionHumanPosture,
        ratio: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture =>
        twist(stance.lower(posture, ratio, projection), turn * ratio),
    };
  }

  /*
   * Both feet's plant windows over a pick up: each planted throughout, but a
   * foot that steps, planted from its landing on the way down to its lifting on
   * the way back, the stance's share mapped to the pick up's seconds through
   * its minimum-jerk descent over the reach and return after the lift.
   * Parameter stance: The stance the pick up took, if any.
   * Parameter planted: The feet the entry bears on and the frame each bears on,
   * when the caller reads its entry: a foot the entry holds off any support
   * (a seated body's hanging foot) keeps no plant window unless it steps, and
   * a planted foot keeps its own support frame. Both feet on the ground when
   * absent.
   * Returns: From the reach's length (seconds), when the lift ends (seconds),
   * the return's length (seconds) and the share of the way down the stance
   * holds at the lift's end, from which the return goes up
   * (`pickUpLift.IRaise.share`; 1 where the lift does not straighten it), the
   * windows, shares of the pick up's length.
   */
  export function preparePlants(
    stance: pickUpPosture.IStance | null,
    planted?: IPlanted,
  ): (
    reach: number,
    end: number,
    up: number,
    lifted: number,
  ) => IAutoMovieMotionHumanContactWindow[] {
    const step: pickUpPosture.IStance["step"] = stance?.step;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const timeOf: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerkTime
    > = AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
    return (
      reach: number,
      end: number,
      up: number,
      lifted: number,
    ): IAutoMovieMotionHumanContactWindow[] => {
      const duration: number = end + up;
      // A share of the reach, and the second of the return at which the way
      // back, from `lifted` down to none, passes the share of the way it had
      // then.
      function down(ratio: number): number {
        return (reach * ratio) / duration;
      }
      function back(ratio: number): number {
        return (
          (end + up * timeOf(1 - share(ratio) / lifted)) / duration
        );
      }
      return (["left", "right"] as const).flatMap(
        (foot: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => {
          const part: PlantsPart = foot === "left" ? "leftFoot" : "rightFoot";
          const ground: IAutoMovieMotionHumanContactWindow["support"] = {
            kind: "ground",
          };
          if (step === undefined || step.side !== foot) {
            // The foot keeps the entry's contact: its own support frame, or
            // none for a foot the entry holds off any support.
            if (planted === undefined)
              return [
                { part, kind: "plant", start: 0, end: 1, support: ground },
              ];
            const kept:
              | IAutoMovieMotionHumanContactWindow["support"]
              | undefined =
              foot === "left" ? planted.leftFoot : planted.rightFoot;
            return kept === undefined
              ? []
              : [{ part, kind: "plant", start: 0, end: 1, support: kept }];
          }
          return [
            ...(step.off > 0
              ? [
                  {
                    part,
                    kind: "plant" as const,
                    start: 0,
                    end: down(step.off),
                    support: ground,
                  },
                ]
              : []),
            {
              part,
              kind: "plant",
              start: down(step.on),
              end: back(step.on),
              support: ground,
            },
            ...(step.off > 0
              ? [
                  {
                    part,
                    kind: "plant" as const,
                    start: back(step.off),
                    end: 1,
                    support: ground,
                  },
                ]
              : []),
          ];
        },
      );
    };
  }

  /*
   * The least angle from the facing at which a target is stepped toward with
   * the foot on its side, degrees: every free step to the first lateral
   * direction of a center-out array, 30 degrees off straight ahead, was taken
   * with the ipsilateral leg, while steps straight ahead were taken with either
   * (Charalambous et al. 2024, bioRxiv 10.1101/2024.04.10.588947, Experiment 1,
   * 12 adults: Fig. 1a, regions CA at 12 and RA at 1 and 2 o'clock; Fig. 2a).
   * Nearer the midline no measured band decides, so the foot is chosen by the
   * step itself (`stepped`).
   */
  export const LATERAL: number = 30;
}

/*
 * The alternatives of `PlantsPart`'s site.
 */
type PlantsPart = "leftFoot" | "rightFoot";

/*
 * The alternatives of `TurnedRangeBone`'s site.
 */
type TurnedRangeBone = "chest" | "spine";
