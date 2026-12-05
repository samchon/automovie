import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanSupportAim, IAutoMovieMotionHumanSupportCarry, IAutoMovieMotionHumanPosture, IAutoMovieQuaternion, IAutoMovieVector3, IAutoMovieHumanLimbGoal } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { IPrepared as IHumanSupportAimPrepared } from "./IPrepared";
import type { ICorrection as IHumanSupportAimCorrection } from "./ICorrection";
import { prepareCorrection } from "./prepareCorrection";
import { prepareTaken as humanSupportAimPrepareTaken } from "./prepareTaken";
import { UP } from "./UP";
import { twisted as humanSupportAimTwisted } from "./twisted";
import { bearing as humanSupportAimBearing } from "./bearing";
import { turned as humanSupportAimTurned } from "./turned";
import { RATE as INSTANCE_RATE } from "../../action-preparation/instance/RATE";

/**
 * Prepare an aim kept on a world target from a moving support.
 *
 * Each second re-takes the line from the carried pivot to the target. The
 * free arms' goals turn by the whole yaw about the vertical through the root
 * and rise about the pivot; the trunk takes as much of the yaw as the chest's
 * and spine's axial ranges hold. `check` refuses an act whose arms would
 * present the line further off the trunk's facing than `aim.arms`.
 *
 * @throws {Error} When the range-of-motion table gives the chest or the spine no twist.
 */
export function prepare(
  aim: IAutoMovieMotionHumanSupportAim.IAim,
): IHumanSupportAimPrepared {
  const correction: (
    carry: IAutoMovieMotionHumanSupportCarry.ICarry,
  ) => IHumanSupportAimCorrection = prepareCorrection(aim);
  const taken: (
    joints: IAutoMovieMotionHumanPosture["joints"],
    yaw: number,
  ) => number = humanSupportAimPrepareTaken();
  const turnAbout: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  function about(
    q: IAutoMovieQuaternion,
    origin: IAutoMovieVector3,
    p: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(
        q,
        AutoMovieEngineVector3.subtract(p, origin),
      ),
    );
  }
  return {
    posture: (
      carry: IAutoMovieMotionHumanSupportCarry.ICarry,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const c: IHumanSupportAimCorrection = correction(carry);
      const yawed: IAutoMovieQuaternion = turnAbout(c.yaw);
      const pivot: IAutoMovieVector3 = about(
        yawed,
        posture.root,
        carry.point(aim.pivot),
      );
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        aim.target,
        pivot,
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        line,
        UP,
      );
      const raised: IAutoMovieQuaternion =
        AutoMovieEngineVector3.length(across) === 0
          ? AutoMovieEngineQuaternion.identity()
          : AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineVector3.normalize(across),
            )(c.pitch);
      function move(p: IAutoMovieVector3): IAutoMovieVector3 {
        return about(raised, pivot, about(yawed, posture.root, p));
      }
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        raised,
        yawed,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      for (const limb of ["leftArm", "rightArm"] as const) {
        const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
        if (goal === undefined || goal.on !== undefined) continue;
        limbs[limb] = {
          ...goal,
          point: move(goal.point),
          bend: move(goal.bend),
          ...(goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(turn, goal.rotation),
                ),
              }),
        };
      }
      return {
        ...posture,
        joints: humanSupportAimTwisted(posture.joints, taken(posture.joints, c.yaw)),
        limbs,
      };
    },
    check: (
      made: (t: number) => IAutoMovieMotionHumanPosture,
      carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry,
      end: number,
    ): void => {
      const start: IAutoMovieMotionHumanPosture = made(0);
      const planned: number =
        humanSupportAimBearing(start.yaw, aim.pivot, aim.target) - humanSupportAimTurned(made(end).joints);
      const frames: number = Math.ceil(end * INSTANCE_RATE);
      for (let k: number = 0; k <= frames; k++) {
        const t: number = Math.min(end, k / INSTANCE_RATE);
        const yaw: number = correction(carry(t)).yaw;
        const arms: number = planned + yaw - taken(made(t).joints, yaw);
        if (Math.abs(arms) > aim.arms)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "target",
            value: arms,
            feasible: {
              kind: "range",
              minimum: -aim.arms,
              maximum: aim.arms,
              unit: "deg",
            },
            reason: `keeping the aim from the moving support asks the arms to present the line ${arms.toFixed(0)} degrees off the trunk's facing at ${t.toFixed(2)} s, past the trunk's twist and the arms' ${aim.arms} degrees`,
            fix: "turn the performer or the support toward the target first, or aim for a shorter time",
          });
      }
    },
  };
}
