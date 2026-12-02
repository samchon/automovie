import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { WALK_TICK } from "./WALK_TICK";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";
import { prepareWalkLocomoteSwingPlace } from "./walkLocomoteSwings";
import { WALK_REACH_FADE } from "./walkReach";

/*
 * The plant fitter can re-aim an ankle and tip its toes to hold the ground.
 * Carry its actual pose into the adjacent swing before fading the correction
 * over the existing reach band (Kovar, Schreiner and Gleicher, 2002, §4.5).
 * Prepare only the endpoints where the foot changes which solver it uses.
 */
export function prepareWalkSwingSeams(
  body: IAutoMovieMotionHumanBody,
  swings: readonly IWalkLocomoteSwingsSwing[],
  posture: (
    side: AutoMovieHumanSide,
    t: number,
  ) => IAutoMovieMotionHumanPosture,
): (
  side: AutoMovieHumanSide,
  swing: Flight,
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
  const placeLeft: (off: number) => number = prepareWalkLocomoteSwingPlace(
    swings,
    "left",
  );
  const placeRight: (off: number) => number = prepareWalkLocomoteSwingPlace(
    swings,
    "right",
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (side, swing, goal, joints) => {
    const u: number = swing.u;
    const edge: number = u < WALK_REACH_FADE ? u : 1 - u;
    if (edge >= WALK_REACH_FADE) return { goal, joints };
    const seams: ISeams | undefined =
      correction[(side === "left" ? placeLeft : placeRight)(swing.off)];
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

/*
 * A swinging leg's goal and the joints, carried over the seams.
 */
export interface IWalkSwingSeamsAdjusted {
  goal: IAutoMovieHumanLimbGoal;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

/*
 * A foot as the plant fitter holds it and as its goal alone has it, at a
 * second.
 */
interface IReaders {
  planted: (t: number) => IFoot;
  flying: (t: number) => IFoot;
}

/*
 * A foot's goal and toes in a posture.
 */
interface IFields {
  goal: IAutoMovieHumanLimbGoal;
  toes: readonly [number, number, number];
}

/*
 * Prepare one foot's two readings.
 */
function prepareReaders(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
): IReaders {
  const left: boolean = side === "left";
  const foot: AutoMovieHumanoidBone = left ? "leftFoot" : "rightFoot";
  const knee: AutoMovieHumanoidBone = left ? "leftLowerLeg" : "rightLowerLeg";
  const toe: AutoMovieHumanoidBone = left ? "leftToes" : "rightToes";
  const footAt: number = left
    ? AutoMovieEngineBoneIndex.leftFoot
    : AutoMovieEngineBoneIndex.rightFoot;
  const kneeAt: number = left
    ? AutoMovieEngineBoneIndex.leftLowerLeg
    : AutoMovieEngineBoneIndex.rightLowerLeg;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, [foot]);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    foot,
    knee,
  ]);
  const fields: (posture: IAutoMovieMotionHumanPosture) => IFields = left
    ? ({ limbs, joints }) => ({ goal: limbs.leftLeg!, toes: joints.leftToes! })
    : ({ limbs, joints }) => ({
        goal: limbs.rightLeg!,
        toes: joints.rightToes!,
      });
  return {
    planted: (t: number): IFoot => {
      const { pose }: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolve(posture(t));
      const bones: IAutoMovieResolvedBones = bonesOf(pose);
      return {
        ankle: bones[footAt]!.worldPosition,
        knee: bones[kneeAt]!.worldPosition,
        rotation: bones[footAt]!.worldRotation,
        toes: pose.joints.find((joint) => joint.bone === toe)?.flexion ?? 0,
      };
    },
    flying: (t: number): IFoot => {
      const raw: IAutoMovieMotionHumanPosture = posture(t);
      const { goal, toes }: IFields = fields(raw);
      return {
        ankle: goal.point,
        knee: goal.bend,
        rotation: goal.rotation!,
        toes: toes[0],
      };
    },
  };
}

interface IFoot {
  ankle: IAutoMovieVector3;
  knee: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  toes: number;
}

interface IAdjustment {
  ankle: IAutoMovieVector3;
  knee: IAutoMovieVector3;
  turn: (u: number) => IAutoMovieQuaternion;
  toes: number;
}

interface ISeams {
  departure: IAdjustment | undefined;
  landing: IAdjustment;
}

type Flight = NonNullable<IAutoMovieMotionHumanWalkFoot.IScheduled["swing"]>;

/*
 * One tick along the owning phase's existing backward endpoint estimate.
 */
function extrapolate(last: IFoot, previous: IFoot): IFoot {
  return {
    ankle: AutoMovieEngineVector3.add(
      last.ankle,
      AutoMovieEngineVector3.subtract(last.ankle, previous.ankle),
    ),
    knee: AutoMovieEngineVector3.add(
      last.knee,
      AutoMovieEngineVector3.subtract(last.knee, previous.knee),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          last.rotation,
          AutoMovieEngineQuaternion.inverse(previous.rotation),
        ),
        last.rotation,
      ),
    ),
    toes: 2 * last.toes - previous.toes,
  };
}

/*
 * The unconstrained goal's correction at the change of solver.
 */
function difference(held: IFoot, free: IFoot): IAdjustment {
  return {
    ankle: AutoMovieEngineVector3.subtract(held.ankle, free.ankle),
    knee: AutoMovieEngineVector3.subtract(held.knee, free.knee),
    turn: AutoMovieEngineQuaternion.prepareSlerp(
      { x: 0, y: 0, z: 0, w: 1 },
      AutoMovieEngineQuaternion.multiply(
        held.rotation,
        AutoMovieEngineQuaternion.inverse(free.rotation),
      ),
    ),
    toes: held.toes - free.toes,
  };
}
