import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanHeldWorkWork,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IHeldWorkPush } from "./IHeldWorkPush";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { HUMAN_GRASP_TURNS } from "../../compose/internal/HUMAN_GRASP_TURNS";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanGraspSearch } from "../../compose/internal/prepareHumanGraspSearch";
import { pickUpPosture } from "../../handling/internal/pickUpPosture";
import { prepareHeldStrokeDrives } from "../held-stroke/prepareHeldStrokeDrives";
import { prepareHeldStrokeMount } from "../held-stroke/prepareHeldStrokeMount";
import { requireHeldStrokeReach } from "../held-stroke/requireHeldStrokeReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { admitHeldWork } from "./admitHeldWork";
import { HELD_WORK_LEVEL_RIM } from "./HELD_WORK_LEVEL_RIM";
import { HELD_WORK_MAXIMUM_TIP } from "./HELD_WORK_MAXIMUM_TIP";
import { prepareHeldDigits } from "./prepareHeldDigits";
import { prepareHeldWorkPush } from "./prepareHeldWorkPush";

/*
 * Work a prop the hand already holds without letting go: the fingers drive its
 * articulations (scissor blades closed by their rings, a folding knife's blade
 * swung open on its pivot, a chopstick pinched), the hand may first carry it to
 * a place in the performer's floor frame (a tray on the palm at shoulder
 * height, an umbrella over the head, kept level when asked), and the prop may
 * take another prop onto one of its sockets at the end (a morsel pinched
 * between chopstick tips). The free hand may push a part the drive moves while
 * the holding hand keeps still (an umbrella's runner pushed up its shaft), the
 * holder first bringing the prop before the body when the free arm cannot reach
 * the part (an extinguisher's pin pulled, workHeldPush). Register as
 * `workHeld`.
 *
 * The grip never opens, so the prop rides the palm's frame throughout and its
 * place is reached by the wrist that holds it there: the hand-to-prop offset
 * the grip keeps, read from the displayed frames at entry, inverted at the
 * place (as `putDown` places a prop). The hand reaches the place in the
 * transport movement time over its travel (`motionHumanTiming`) and
 * stays there, so the hold that persists afterwards carries the prop with the
 * trunk through a walk. A take with no place is reached the same way: the wrist
 * first carries the held prop's take socket onto the prop it takes, the hand
 * keeping its attitude, as a reach to grasp transports the grasping point to
 * the object before the grip closes on it (Jeannerod 1984, J Mot Behav 16:235,
 * the transport and grasp components). The drives run over the work's `seconds`
 * after the transport, each from the performance's travel at the start. Events:
 * the clock's `strokeStart` and `strokeEnd`.
 *
 * Refusals: a work that neither drives, moves nor takes; a hand that does not
 * hold the prop; a place, or a prop to take, beyond the arm; an articulation
 * the prop does not declare or a travel outside its range; a socket the prop
 * lacks.
 */
export const workHeld: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHeldWork.IParams> =
  {
    name: "workHeld",
    interrupts: {
      any: [
        {
          window: { start: "strokeEnd", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    plan,
  };

/*
 * Admit the work, then place the hand, drive the articulations and take the
 * prop.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeldWork.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanHeldWorkWork = admitHeldWork(context.params);
  const side: AutoMovieHumanSide =
    p.hand ?? (context.entry.holds.left === p.prop ? "left" : "right");
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    p.prop,
  );
  const kept: IAutoMovieMotionPropHold = humanHeldHold(context, held);
  const goal: IGoal | undefined =
    p.type === "place"
      ? place(context, p.prop, side, p.at)
      : p.type === "take"
        ? taking(context, p.prop, side, p.take)
        : undefined;
  const push: IHeldWorkPush | undefined =
    p.type === "push"
      ? prepareHeldWorkPush(context, p.prop, p.push, side, p.drive)
      : undefined;
  const tempo: number = context.tempo ?? 1;
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare:
      tempo *
      humanTimingTransport(Math.max(goal?.travel ?? 0, push?.travel ?? 0)),
    attack: tempo * p.duration,
    retract: push === undefined ? 0 : tempo * humanTimingTransport(push.travel),
  });
  const ready: number = clock.time("strokeStart");
  const done: number = clock.time("strokeEnd");
  const toolDrives: IAutoMovieMotionPropDrive[] = prepareHeldStrokeDrives(
    context,
    p.prop,
    p.drive ?? [],
    clock.end,
    ready,
    done,
  );
  const primitives: IAutoMovieMotionHumanPrimitive[] = [
    ...(goal === undefined ? [] : [arm(context, side, clock, ready, goal)]),
    ...(push === undefined
      ? []
      : [push.arm(clock, toolDrives), ...push.holder(clock)]),
  ];
  const digits: (
    t: number,
  ) => Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>> =
    prepareHeldDigits(context, held, p.drive ?? [], toolDrives);
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    clock.end,
  );
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: {
      ...base,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(t);
        return {
          ...posture,
          joints: { ...posture.joints, ...kept.fingers },
          digits: { ...posture.digits, ...digits(t) },
        };
      },
    },
    clock,
    primitives,
    contact: "strokeStart",
  });
  return {
    ...composed,
    hands: push === undefined ? [side] : [side, push.side],
    contacts: [
      ...composed.contacts,
      humanHeldGrip(held),
      ...(push === undefined ? [] : [push.contact(clock)]),
    ],
    holds: [...(composed.holds ?? []), { ...kept, start: 1 }],
    drives: toolDrives,
    mounts:
      p.type === "take"
        ? [prepareHeldStrokeMount(context, p.take, p.prop, done / clock.end)]
        : [],
  };
}

/*
 * The wrist that holds the prop's origin at the place, refused beyond the arm.
 */
function place(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeldWork.IParams>,
  subject: string,
  side: AutoMovieHumanSide,
  at: IAutoMovieMotionHumanHeldWork.IPlace,
): IGoal {
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const point: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: posture.root.x, y: 0, z: posture.root.z },
    yaw: posture.yaw,
  })({ x: side === "left" ? at.out : -at.out, y: at.up, z: at.forward });
  const bone: AutoMovieHumanoidBone = `${side}Hand`;
  const hand: IAutoMovieResolvedBone = preparePoseBones(context.body)(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[bone]]!;
  const prop: IAutoMovieRigidTransform = context
    .prop(subject)
    .frame(context.entry.time);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.worldRotation,
  );
  const offset: IAutoMovieRigidTransform = {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(prop.position, hand.worldPosition),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, prop.rotation),
  };
  // A level prop keeps its declared up on the world's up at whichever
  // heading the arm holds it exactly (`humanGraspReachable`), as a level
  // put down does; another keeps its attitude in the hand.
  const aboutUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function holding(
    rest: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanHand.IWrist {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        rest,
        AutoMovieEngineQuaternion.inverse(offset.rotation),
      ),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineQuaternion.rotateVector(rotation, offset.position),
      ),
      rotation,
    };
  }
  const declared: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      humanFrameTurn(posture.yaw),
      context.prop(subject).prop.frame.rotation,
    ),
  );
  const chosen: IAutoMovieMotionHumanHand.IWrist =
    at.level === true
      ? prepareHumanGraspSearch(context.body, side)(
          posture,
          AutoMovieMotionHumanBend.prepareHang(context.body, side)(posture),
        )(
          (turn: number): IAutoMovieMotionHumanHand.IWrist =>
            holding(AutoMovieEngineQuaternion.multiply(aboutUp(turn), declared)),
          [0],
          undefined,
          HUMAN_GRASP_TURNS,
          undefined,
          pickUpPosture.prepareReaches(context, side)(context.entry.posture),
        ).wrist
      : holding(prop.rotation);
  const rotation: IAutoMovieQuaternion = chosen.rotation;
  const wrist: IAutoMovieVector3 = chosen.point;
  requireHeldStrokeReach(context, side, [wrist], { x: 0, y: 0, z: 0 });
  // A level prop's rim is held within LEVEL of the asked attitude as a
  // hard task limit, since a goal's rotation alone gives way where the arm
  // cannot meet it.
  const rim: IAutoMovieHumanEffectorPointLimit[] =
    at.level === true
      ? [
          { x: HELD_WORK_LEVEL_RIM, y: 0, z: 0 },
          { x: -HELD_WORK_LEVEL_RIM, y: 0, z: 0 },
          { x: 0, y: 0, z: HELD_WORK_LEVEL_RIM },
          { x: 0, y: 0, z: -HELD_WORK_LEVEL_RIM },
        ].map(
          (axis: IAutoMovieVector3): IAutoMovieHumanEffectorPointLimit => ({
            contact: AutoMovieEngineVector3.add(
              offset.position,
              AutoMovieEngineQuaternion.rotateVector(offset.rotation, axis),
            ),
            bound:
              HELD_WORK_LEVEL_RIM * Math.sin((HELD_WORK_MAXIMUM_TIP * Math.PI) / 180),
          }),
        )
      : [];
  return {
    wrist,
    rotation,
    contact: offset.position,
    limits: rim,
    travel: AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(wrist, hand.worldPosition),
    ),
  };
}

/*
 * The wrist that brings the held prop's take socket onto the prop it takes, the
 * hand keeping its attitude: the transport component of a reach to grasp, which
 * carries the grasping point to the object before the grip closes on it
 * (Jeannerod 1984, "The timing of natural prehension movements", J Mot Behav
 * 16:235), the grasping point here the held prop's socket, which rides the
 * wrist rigidly. The wrist goal is the point minus the lever.
 * Refused where the socket is not on the held prop or the wrist lies beyond the
 * arm.
 */
function taking(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeldWork.IParams>,
  subject: string,
  side: AutoMovieHumanSide,
  take: IAutoMovieMotionHumanHeldWork.IMount,
): IGoal {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const socket: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === take.point,
    );
  if (socket === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: take.point,
      feasible: {
        kind: "alternatives",
        values: (reader.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${subject} has no contact called ${take.point}`,
      fix: "name a contact the receiving prop declares",
    });
  const hand: IAutoMovieResolvedBone = preparePoseBones(context.body)(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const frame: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      socket.frame.translation,
    ),
  );
  const rotation: IAutoMovieQuaternion = hand.worldRotation;
  const contact: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    AutoMovieEngineVector3.subtract(point, hand.worldPosition),
  );
  const target: IAutoMovieVector3 = context
    .prop(take.prop)
    .frame(context.entry.time).position;
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target,
    AutoMovieEngineQuaternion.rotateVector(rotation, contact),
  );
  requireHeldStrokeReach(context, side, [wrist], { x: 0, y: 0, z: 0 });
  return {
    wrist,
    rotation,
    contact,
    limits: [],
    travel: AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(wrist, hand.worldPosition),
    ),
  };
}

/*
 * The holding arm carried to the place and kept there.
 */
function arm(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeldWork.IParams>,
  side: AutoMovieHumanSide,
  clock: IAutoMovieMotionClock,
  ready: number,
  goal: IGoal,
): IAutoMovieMotionHumanPrimitive {
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    side,
  )(context.entry.posture);
  // The ease into the hold: none to ease over when the hold is at the start.
  const weight: (t: number) => number =
    ready > 0
      ? (t: number): number => {
          const u: number = Math.min(1, Math.max(0, t / ready));
          return u * u * (3 - 2 * u);
        }
      : (): number => 1;
  return humanArmCarryCarried({
    body: context.body,
    side,
    start: 0,
    end: clock.end,
    span: { start: 0, ready, relax: clock.end, end: clock.end },
    // The whole clock is the law's own, lengthened by a slower tempo.
    together: humanArmPlannedTogether(context.handover, true, context.tempo),
    rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
    weight,
    goal: (
      _posture: IAutoMovieMotionHumanPosture,
      _t: number,
    ): IAutoMovieHumanLimbGoal => ({
      point: goal.wrist,
      rotation: goal.rotation,
      contact: goal.contact,
      ...(goal.limits.length === 0 ? {} : { limits: goal.limits }),
      bend,
    }),
  });
}

/*
 * The wrist that holds the prop at its place.
 */
interface IGoal {
  /*
   * The wrist, world metres.
   */
  wrist: IAutoMovieVector3;

  /*
   * The hand's attitude, world.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The prop's origin from the wrist in the hand's frame, metres.
   */
  contact: IAutoMovieVector3;

  /*
   * The hard limits that keep a level prop level; none otherwise.
   */
  limits: IAutoMovieHumanEffectorPointLimit[];

  /*
   * The wrist's travel from entry, metres.
   */
  travel: number;
}
