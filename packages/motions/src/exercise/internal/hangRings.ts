import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWorkout,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareHumanElbowPole } from "../../compose/internal/prepareHumanElbowPole";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { humanFrameHeading } from "../../posture/internal/humanFrameHeading";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * A workout's writer whose fists are hung on two grips, as still rings are hung
 * (rings): the hanging kinds keep the two fists' middle on the support's
 * middle, which leaves each fist off its own grip by however far the arms'
 * spread differs from the grips'. Here each fist is laid on its own grip while
 * the plan declares that hand's grip window, turned as the keyed arm holds it
 * and with the keyed elbow's side (its pole out along the olecranon,
 * `motionHumanElbowPole`), so a hang and a dip keep their own grips;
 * over `REACH` seconds before the window and after it the fist moves from where
 * the keyed arm holds it to the grip and back. A support of one grip leaves the
 * writer as it is.
 * Parameter write: The workout's keyed writer.
 * Parameter context: The action's context; its `on` names the support.
 * Parameter contacts: The plan's contact windows, read for the hands' grips on the
 * support.
 * Parameter duration: The action's seconds.
 * Returns: The writer with the fists laid on their grips.
 */
export function hangRings(
  write: IAutoMovieMotionHumanPrimitive["write"],
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWorkout.IParams>,
  contacts: readonly IAutoMovieMotionHumanContactWindow[],
  duration: number,
): IAutoMovieMotionHumanPrimitive["write"] {
  const on: IAutoMovieMotionHumanWorkout.IParams["on"] = context.params.on;
  if (on?.other === undefined) return write;
  const read: IAutoMovieMotionHumanPropReader = context.prop(on.prop);
  const placed: IAutoMovieRigidTransform = read.frame(context.offset);
  function point(id: string): IAutoMovieVector3 {
    const found: IAutoMovieAffordance = (read.prop.affordances ?? []).find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    )!;
    return AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        found.frame.translation,
      ),
    );
  }
  const first: IAutoMovieVector3 = point(on.affordance);
  const second: IAutoMovieVector3 = point(on.other);
  // The grip on each hand's own side: the one farther toward the left.
  const yaw: number = humanFrameHeading(placed.rotation);
  const left: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw,
  })({ x: 1, y: 0, z: 0 });
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const leftmost: boolean =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(first, second),
      left,
    ) >= 0;
  const grips: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: leftmost ? first : second,
    right: leftmost ? second : first,
  };
  const fists: IFist[] = [];
  for (const side of ["left", "right"] as const) {
    const hand: AutoMovieHumanoidBone =
      side === "left" ? "leftHand" : "rightHand";
    const windows: IAutoMovieMotionHumanContactWindow[] = contacts.filter(
      (c: IAutoMovieMotionHumanContactWindow): boolean =>
        c.part === hand &&
        c.kind === "grip" &&
        c.support.kind === "prop" &&
        c.support.subject === on.prop,
    );
    if (windows.length === 0) continue;
    const lower: AutoMovieHumanoidBone =
      side === "left" ? "leftLowerArm" : "rightLowerArm";
    const spans: { start: number; end: number }[] = windows.map(
      (c: IAutoMovieMotionHumanContactWindow): { start: number; end: number } => ({
        start: c.start * duration,
        end: c.end * duration,
      }),
    );
    fists.push({
      side,
      limb: side === "left" ? "leftArm" : "rightArm",
      bonesOf: preparePoseBones(context.body, [hand, lower]),
      handAt: AutoMovieEngineBoneIndex[hand],
      lowerAt: AutoMovieEngineBoneIndex[lower],
      goalOf: prepareHumanArmTargetGoal(context.body, side),
      poleOf: prepareHumanElbowPole(context.body, side),
      grip: grips[side],
      weight: (t: number): number => {
        let w: number = 0;
        for (const span of spans) {
          const ratio: number =
            t < span.start
              ? share(Math.max(0, 1 - (span.start - t) / REACH))
              : t < span.end
                ? 1
                : share(Math.max(0, 1 - (t - span.end) / REACH));
          w = Math.max(w, ratio);
        }
        return w;
      },
    });
  }
  return (
    base: IAutoMovieMotionHumanPosture,
    t: number,
    before?: (t: number) => IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture => {
    const keyed: IAutoMovieMotionHumanPosture = write(
      base,
      t,
      before,
      projection,
    );
    let limbs: IAutoMovieMotionHumanPosture["limbs"] = keyed.limbs;
    for (const fist of fists) {
      const w: number = fist.weight(t);
      if (w <= 0) continue;
      // The key decides the fist's attitude and the elbow's side; the grip
      // decides where the fist is.
      const free: IAutoMovieMotionHumanPosture = {
        ...keyed,
        limbs:
          fist.side === "left"
            ? { ...keyed.limbs, leftArm: undefined }
            : { ...keyed.limbs, rightArm: undefined },
      };
      const bones: IAutoMovieResolvedBones = fist.bonesOf(
        resolve(free).pose,
      );
      const from: IAutoMovieResolvedBone =
        bones[fist.handAt]!;
      const goal: IAutoMovieHumanLimbGoal = fist.goalOf({
        surface: "grip",
        shape: "fist",
        point: fist.grip,
        rotation: from.worldRotation,
        bend: fist.poleOf(
          free,
          from.worldPosition,
          bones[fist.lowerAt]!.worldPosition,
        ),
      });
      const laid: IAutoMovieHumanLimbGoal =
        w >= 1
          ? goal
          : {
              ...goal,
              point: AutoMovieEngineVector3.prepareLerp(
                from.worldPosition,
                goal.point,
              )(w),
            };
      limbs =
        fist.side === "left"
          ? { ...limbs, leftArm: laid }
          : { ...limbs, rightArm: laid };
    }
    return limbs === keyed.limbs ? keyed : { ...keyed, limbs };
  };
}
/*
 * Seconds a fist takes to come onto its grip before the window and to leave it
 * after (provisional: the workout's setup beat).
 */
const REACH: number = 0.25;

/*
 * The alternatives of `FistLimb`'s site.
 */
type FistLimb = "leftArm" | "rightArm";

/*
 * One fist laid on its grip over the plan's windows.
 */
interface IFist {
  /*
   * The side.
   */
  side: AutoMovieHumanSide;

  /*
   * The arm's limb.
   */
  limb: FistLimb;

  /*
   * The two bones of a pose, prepared once, and where each stands among them.
   */
  bonesOf: ReturnType<typeof preparePoseBones>;
  handAt: number;
  lowerAt: number;

  /*
   * The fist's arm goal and the elbow's pole, prepared once for the side.
   */
  goalOf: ReturnType<typeof prepareHumanArmTargetGoal>;
  poleOf: ReturnType<typeof prepareHumanElbowPole>;

  /*
   * The grip's world point.
   */
  grip: IAutoMovieVector3;

  /*
   * The weight of the goal at an action second.
   */
  weight(t: number): number;
}
