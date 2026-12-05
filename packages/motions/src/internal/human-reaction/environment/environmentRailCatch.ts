import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEnvironmentRecovery,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";
import { planSupport } from "../../support-contacts/planSupport";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { floor as humanSupportFrameFloor } from "../../carrier-support/human-support-frame/floor";

/**
 * Brace a hand on a named rail after a lost foot.
 *
 * The hand closes on the bar's nearest point to the shoulder while the
 * remaining foot bears, the lost foot comes down `STEP` foot lengths along the
 * trip, and the hand lets go into an upright stance. The shared support law
 * (`support.plan`) fits the three stances and their windows, the grip bearing
 * `LOAD`.
 *
 * @param context The response's context, its entry with the lost foot
 *   released.
 * @param rail The rail and the bracing hand.
 * @param lost The foot that lost its support.
 * @param direction The trip's or slide's horizontal unit direction.
 * @returns The braced recovery, ending standing.
 * @throws If the rail moves, is not a finite bar or is beyond the hand's
 *   reach.
 */
export function environmentRailCatch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanEnvironmentRecovery.IParams>,
  rail: IAutoMovieMotionHumanEnvironmentRecovery.IRail,
  lost: AutoMovieHumanSide,
  direction: IAutoMovieVector3,
): IAutoMovieMotionHumanActionPlan {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(rail.prop);
  const bar: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (item: IAutoMovieAffordance): boolean =>
      item.kind === "bar" && item.id === rail.point,
  );
  if (
    reader.prop.fixed !== true ||
    reader.prop.motion !== undefined ||
    reader.prop.hasArticulations === true ||
    bar?.length === undefined
  )
    throw refuse(rail.point, "the authored rail must be a fixed bar");
  const world: IAutoMovieRigidTransform = reader.frame(context.offset);
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(world.rotation, bar.frame.rotation),
    { x: 1, y: 0, z: 0 },
  );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    world.position,
    AutoMovieEngineQuaternion.rotateVector(
      world.rotation,
      bar.frame.translation,
    ),
  );
  const body: IAutoMovieMotionHumanBody = context.body;
  const posed: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  const shoulder: IAutoMovieVector3 =
    posed[
      rail.hand === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;

  // The grip's nearest point on the bar's grippable span to the shoulder.
  const half: number = (bar.length - (bar.aperture ?? 0)) / 2;
  const axial: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(shoulder, middle),
    axis,
  );
  const goal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    middle,
    AutoMovieEngineVector3.scale(axis, Math.max(-half, Math.min(half, axial))),
  );
  if (
    half <= 0 ||
    AutoMovieEngineVector3.distance(shoulder, goal) >
      body.measure.upperArm + body.measure.forearm + REACH
  )
    throw refuse(rail.point, "the bar is outside the entering hand's reach");

  const mark: IAutoMovieMotionHumanSupport.IContact = {
    part: rail.hand === "left" ? "leftHand" : "rightHand",
    kind: "grip",
    target: { kind: "prop", subject: rail.prop, point: rail.point },
  };
  const settled: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    {
      ...AutoMovieEngineVector3.add(
        context.entry.posture.root,
        AutoMovieEngineVector3.scale(direction, body.measure.footLength * STEP),
      ),
      y: humanSupportFrameFloor(body, context.entry),
    },
    context.entry.posture.yaw,
  );
  function bearing(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanSupport.IContact {
    let at: IAutoMovieVector3;
    if (side === lost) {
      const limb: IAutoMovieHumanLimbGoal =
        side === "left" ? settled.limbs.leftLeg! : settled.limbs.rightLeg!;
      const toe = prepareHumanFootPoint(body, side, "mtp")();
      at = toe({
        ankle: limb.point,
        rotation: limb.rotation!,
      });
    } else
      at =
        posed[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftToes
            : AutoMovieEngineBoneIndex.rightToes
        ]!.worldPosition;
    return {
      part: side === "left" ? "leftFoot" : "rightFoot",
      kind: "bear",
      target: {
        kind: "point",
        at,
        frame: "world",
        normal: { x: 0, y: 1, z: 0 },
      },
    };
  }
  const anchor: IAutoMovieMotionHumanSupport.IContact = bearing(
    lost === "left" ? "right" : "left",
  );
  const recovered: IAutoMovieMotionHumanSupport.IContact = bearing(lost);
  const plan: IAutoMovieMotionHumanActionPlan = planSupport({
    ...context,
    params: {
      stances: [
        { contacts: [anchor, mark], duration: CATCH, event: "railCaught" },
        {
          contacts: [anchor, recovered, mark],
          duration: RECOVER,
          event: "footRecovered",
        },
        {
          contacts: [anchor, recovered],
          duration: LET_GO,
          event: "railReleased",
          prefer: GET_UP_POSES.stood,
        },
      ],
    },
    prepareAim: prepareAim(context, rail, goal),
  });
  return {
    ...plan,
    contacts: plan.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow =>
        window.kind === "grip" ? { ...window, load: LOAD } : window,
    ),
    base: { kind: "standing" },
  };
}

/**
 * Prepare the aim that answers the rail's target with the grip's nearest point
 * and leaves any other target to the context.
 *
 * @param context The response's context.
 * @param rail The rail and the bracing hand.
 * @param goal The grip's nearest point on the bar, world.
 * @returns The reader of the aim by a target, at a second.
 */
function prepareAim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanEnvironmentRecovery.IParams>,
  rail: IAutoMovieMotionHumanEnvironmentRecovery.IRail,
  goal: IAutoMovieVector3,
): IAutoMovieMotionHumanActionContext["prepareAim"] {
  return (target: IAutoMovieMotionTarget) =>
    target.kind === "prop" &&
    target.subject === rail.prop &&
    target.point === rail.point
      ? () => ({ point: goal, normal: { x: 0, y: 1, z: 0 } })
      : context.prepareAim(target);
}

/**
 * Seconds to close the hand on the rail while the lost foot hangs
 * (provisional).
 */
const CATCH: number = 0.38;

/**
 * Seconds to set the lost foot down while the hand holds (provisional).
 */
const RECOVER: number = 0.45;

/**
 * Seconds to let go of the rail and stand (provisional).
 */
const LET_GO: number = 0.38;

/**
 * How far ahead along the trip the lost foot recovers, foot lengths
 * (provisional: a short capture step).
 */
const STEP: number = 0.48;

/**
 * The rail's share of the body weight while the hand braces (provisional).
 */
const LOAD: number = 0.15;

/**
 * Reach slack beyond the straight arm, metres (provisional: the shoulder's
 * protraction).
 */
const REACH: number = 0.03;

/**
 * The rail catch's affordance refusal.
 */
function refuse(value: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "rail.point",
    value,
    reason,
    fix: "stage a fixed bar within the bracing hand's reach",
  });
}
