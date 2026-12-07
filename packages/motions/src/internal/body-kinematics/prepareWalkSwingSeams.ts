import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IWalkLocomoteSwingPlaces } from "../locomotion/IWalkLocomoteSwingPlaces";
import type { IWalkSwingSeamsAdjusted } from "../locomotion/IWalkSwingSeamsAdjusted";
import { WALK_REACH_FADE } from "../locomotion/WALK_REACH_FADE";
import { WALK_TICK } from "../locomotion/WALK_TICK";
import type { IWalkStepFootFlight } from "../walk-step-schedule/IWalkStepFootFlight";
import type { IWalkLocomoteSwingsSwing } from "../walking-terrain/IWalkLocomoteSwingsSwing";
import type { IAdjustment } from "./prepare-walk-swing-seams/IAdjustment";
import type { IReaders } from "./prepare-walk-swing-seams/IReaders";
import type { ISeams } from "./prepare-walk-swing-seams/ISeams";
import { difference } from "./prepare-walk-swing-seams/difference";
import { extrapolate } from "./prepare-walk-swing-seams/extrapolate";
import { prepareReaders } from "./prepare-walk-swing-seams/prepareReaders";

/**
 * The plant fitter can re-aim an ankle and tip its toes to hold the ground.
 * Carry its actual pose into the adjacent swing before fading the correction
 * over the existing reach band (Kovar, Schreiner and Gleicher, 2002, §4.5).
 * Prepare only the endpoints where the foot changes which solver it uses.
 */
export function prepareWalkSwingSeams(
  body: IAutoMovieMotionHumanBody,
  swings: readonly IWalkLocomoteSwingsSwing[],
  places: IWalkLocomoteSwingPlaces,
  posture: (
    side: AutoMovieHumanSide,
    t: number,
  ) => IAutoMovieMotionHumanPosture,
): (
  side: AutoMovieHumanSide,
  swing: IWalkStepFootFlight,
  goal: IAutoMovieHumanLimbGoal,
  joints: IAutoMovieMotionHumanPosture["joints"],
) => IWalkSwingSeamsAdjusted {
  const left: IReaders = prepareReaders(body, "left", (t) =>
    posture("left", t),
  );
  const right: IReaders = prepareReaders(body, "right", (t) =>
    posture("right", t),
  );
  // Each swing's seams, in the swings' order.
  const correction: readonly ISeams[] = swings.map(
    ({ side, off, on }: IWalkLocomoteSwingsSwing): ISeams => {
      const { planted, flying }: IReaders = side === "left" ? left : right;
    const departTick: number = Math.min(WALK_TICK, off / 2);
    const landTick: number = Math.min(WALK_TICK, (on - off) / 2);
    return {
      departure:
        off === 0
          ? undefined
          : difference(
              extrapolate(
                planted(off - departTick),
                planted(off - 2 * departTick),
              ),
              flying(off),
            ),
      landing: difference(
        planted(on),
        extrapolate(flying(on - landTick), flying(on - 2 * landTick)),
      ),
    };
    },
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (side, swing, goal, joints) => {
    const u: number = swing.u;
    const edge: number = u < WALK_REACH_FADE ? u : 1 - u;
    if (edge >= WALK_REACH_FADE) return { goal, joints };
    const place: number | undefined = places[side][swing.place];
    const seams: ISeams | undefined =
      place === undefined ? undefined : correction[place];
    const adjustment: IAdjustment | undefined =
      u < WALK_REACH_FADE ? seams?.departure : seams?.landing;
    if (adjustment === undefined) return { goal, joints };
    const weight: number = 1 - share(edge / WALK_REACH_FADE);
    const toes: readonly [number, number, number] = [
      (side === "left" ? joints.leftToes : joints.rightToes)![0] +
        weight * adjustment.toes,
      0,
      0,
    ];
    return {
      goal: {
        ...goal,
        point: AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineVector3.scale(adjustment.ankle, weight),
        ),
        bend: AutoMovieEngineVector3.add(
          goal.bend,
          AutoMovieEngineVector3.scale(adjustment.knee, weight),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          adjustment.turn(weight),
          goal.rotation!,
        ),
      },
      joints:
        side === "left"
          ? { ...joints, leftToes: toes }
          : { ...joints, rightToes: toes },
    };
  };
}
