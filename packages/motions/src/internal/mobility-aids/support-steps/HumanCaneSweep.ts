import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCaneSweep,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import type { TrajectoryArmGoalLimb } from "../../../compose/internal/TrajectoryArmGoalLimb";
import { humanBaseUnder } from "../../../compose/internal/humanBaseUnder";
import { humanHeldGrip } from "../../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../../compose/internal/humanHeldHold";
import { motionHumanHeld } from "../../../compose/internal/motionHumanHeld";
import { trajectoryArmGoal } from "../../../compose/internal/trajectoryArmGoal";
import { HumanWornItem } from "../../../dressing/internal/HumanWornItem";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../../posture/internal/HumanHand";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import { prepareHumanFramePoint } from "../../../posture/internal/prepareHumanFramePoint";
import { HUMAN_CANE_SWEEP_DATA_BEYOND, HUMAN_CANE_SWEEP_DATA_AHEAD } from "./HumanCaneSweepData";
import {
  humanCaneSweepTouches,
  type IHumanCaneSweepTouchesTouch,
  HUMAN_CANE_SWEEP_TOUCHES_REACH,
  HUMAN_CANE_SWEEP_TOUCHES_RETURN,
  prepareHumanCaneSweepTouchesTip,
  type IHumanCaneSweepTouchesTip,
} from "./humanCaneSweepTouches";

/*
 * Sweep a long cane while walking, performed over the walk. The cane hand is
 * held at the midline, `AHEAD` of the forearm before the hips at the waist's
 * height (the hand's place in the walker's moving frame). The walk's own steps
 * are read from its posture at `humanCaneSweepTouches.RATE`: each instant a
 * leg's goal becomes planted while the hand holds the cane pose (after the
 * `humanCaneSweepTouches.REACH` to it and before the
 * `humanCaneSweepTouches.RETURN` from it) is a landing, and at each landing the
 * tip touches the floor on the opposite side, `BEYOND` outside the body's
 * widest part (the shoulder and the upper arm), as the two-point touch places
 * it. Between two touches the tip crosses on a minimum-jerk share, lifted at
 * most `humanCaneSweepTouches.LIFT` (two-point) or sliding on the floor
 * (constant contact); before the first touch and after the last it rests on
 * that touch's place. At every second the tip's reach ahead is solved so the
 * hand's grip, held on the cane as the cane was taken up, spans from the
 * midline to the tip, the cane swung onto that line and turned about it so the
 * thumb's side points as near up as it can: the handshake grip (Washington
 * State School for the Blind, "White Cane Technique - 2 Point Touch": the cane
 * held "almost like ... shaking hands", the index finger out), whose sweep
 * comes from the wrist side to side and never from rolling it (Guide Dogs UK,
 * "Touch technique with your long cane": "All the movement should be from your
 * wrist. It should be a side-to-side movement rather than a rolling movement");
 * the hand that holds it is placed for that frame (`HumanWornItem.prepareHolding`) and
 * laid as one trajectory (`trajectoryArmGoal`), under a grip window on the cane that
 * keeps it in the hand and a hold that leaves it there; the hand it drives
 * keeps that hold's grip, the fingers it held the cane with as the sweep was
 * entered. Each touch is a waypoint of the arm's trajectory
 * (`trajectoryArmGoalKnotted`). Events: `touch<n>`. A cane too short to reach the
 * floor ahead, or a walk with no landing in the span, is refused.
 */
export const HumanCaneSweep: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCaneSweep> =
  {
    name: "caneSweep",
    interrupts: {},
    overlay: true,
    plan: planHumanCaneSweep,
  };

/*
 * Sweep a long cane while walking, performed over the walk. The cane hand is
 * held at the midline, `AHEAD` of the forearm before the hips at the waist's
 * height (the hand's place in the walker's moving frame). The walk's own steps
 * are read from its posture at `humanCaneSweepTouches.RATE`: each instant a
 * leg's goal becomes planted while the hand holds the cane pose (after the
 * `humanCaneSweepTouches.REACH` to it and before the
 * `humanCaneSweepTouches.RETURN` from it) is a landing, and at each landing the
 * tip touches the floor on the opposite side, `BEYOND` outside the body's
 * widest part (the shoulder and the upper arm), as the two-point touch places
 * it. Between two touches the tip crosses on a minimum-jerk share, lifted at
 * most `humanCaneSweepTouches.LIFT` (two-point) or sliding on the floor
 * (constant contact); before the first touch and after the last it rests on
 * that touch's place. At every second the tip's reach ahead is solved so the
 * hand's grip, held on the cane as the cane was taken up, spans from the
 * midline to the tip, the cane swung onto that line and turned about it so the
 * thumb's side points as near up as it can: the handshake grip (Washington
 * State School for the Blind, "White Cane Technique - 2 Point Touch": the cane
 * held "almost like ... shaking hands", the index finger out), whose sweep
 * comes from the wrist side to side and never from rolling it (Guide Dogs UK,
 * "Touch technique with your long cane": "All the movement should be from your
 * wrist. It should be a side-to-side movement rather than a rolling movement");
 * the hand that holds it is placed for that frame (`HumanWornItem.prepareHolding`) and
 * laid as one trajectory (`trajectoryArmGoal`), under a grip window on the cane that
 * keeps it in the hand and a hold that leaves it there; the hand it drives
 * keeps that hold's grip, the fingers it held the cane with as the sweep was
 * entered. Each touch is a waypoint of the arm's trajectory
 * (`trajectoryArmGoalKnotted`). Events: `touch<n>`. A cane too short to reach the
 * floor ahead, or a walk with no landing in the span, is refused.
 */
function planHumanCaneSweep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCaneSweep>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanCaneSweep = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  AutoMovieMotionHumanRefusal.Bound.above("duration", p.duration, 0, "s");
  const side: AutoMovieHumanSide = p.hand ?? "right";
  const carrier: IAutoMovieMotionHumanActionContext["carrier"] =
    context.carrier;
  if (carrier === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "carrier",
      value: null,
      reason: "a cane is swept over a walk",
      fix: "perform the sweep over a walk",
    });
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    p.prop,
  );
  function site(id: string): IAutoMovieVector3 {
    const found: IAutoMovieAffordance | undefined = held.affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: p.prop,
        reason: `${p.prop} declares no ${id} for a long cane`,
        fix: "give the cane a grip and a tip",
      });
    return found.frame.translation;
  }
  const tipLocal: IAutoMovieVector3 = site("tip");
  // The hand on the cane as it took the cane up (`held.frame`, the cane in
  // the hand's grip frame): the grip socket's place and the hand's attitude
  // in the cane's frame, and the socket's distance to the tip.
  const inHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    held.frame.rotation,
  );
  const gripLocal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineQuaternion.rotateVector(inHand, held.frame.position),
    -1,
  );
  const length: number = AutoMovieEngineVector3.distance(gripLocal, tipLocal);
  const shaft: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(gripLocal, tipLocal),
  );
  // The hand's thumb side, the rig hand's +Z, in the cane's frame.
  const thumb: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inHand,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const wide: number =
    m.shoulderHalfWidth + m.upperArmRadius + HUMAN_CANE_SWEEP_DATA_BEYOND;

  // The walk's landings, from its planted legs, while the hand holds the
  // cane pose: after the reach to it and before the return from it.
  const touches: IHumanCaneSweepTouchesTouch[] = humanCaneSweepTouches(
    (t: number): Record<AutoMovieHumanSide, boolean> => {
      const posture: IAutoMovieMotionHumanPosture = carrier.posture(t);
      return {
        left: posture.limbs.leftLeg?.planted === true,
        right: posture.limbs.rightLeg?.planted === true,
      };
    },
    p.duration,
  );
  const ready: number = Math.min(HUMAN_CANE_SWEEP_TOUCHES_REACH, p.duration / 2);
  const relax: number = Math.max(
    p.duration / 2,
    p.duration - HUMAN_CANE_SWEEP_TOUCHES_RETURN,
  );

  // The cane's frame at a second: the hand's grip at the midline, the tip at
  // its touch, and the cane turned about its shaft so the thumb stays on top.
  const forearm: number = HUMAN_CANE_SWEEP_DATA_AHEAD * m.forearm;
  const twoPoint: boolean = (p.technique ?? "twoPoint") === "twoPoint";
  const reach: number = length * length;
  const tipAt: ReturnType<typeof prepareHumanCaneSweepTouchesTip> =
    prepareHumanCaneSweepTouchesTip(touches, wide, twoPoint);
  function frameAt(
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform {
    const frame: IAutoMovieMotionHumanFrame = {
      origin: posture.root,
      yaw: posture.yaw,
    };
    const forward: IAutoMovieVector3 = humanFrameForward(posture.yaw);
    const hand: IAutoMovieVector3 = {
      ...prepareHumanFramePoint(frame)({
        x: 0,
        y: 0,
        z: forearm,
      }),
      y: m.waistHeight,
    };
    const { lateral, height }: IHumanCaneSweepTouchesTip = tipAt(t);
    const drop: number = hand.y - height;
    const ahead2: number = reach - drop * drop - lateral * lateral;
    if (ahead2 <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: p.prop,
        reason: `the cane's ${(length * 1000).toFixed(0)} mm from grip to tip does not reach the floor beside the body from the hand at ${(hand.y * 1000).toFixed(0)} mm`,
        fix: "use a cane fitted to the sternum",
      });
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        { x: hand.x, y: height, z: hand.z },
        AutoMovieEngineVector3.scale(forward, Math.sqrt(ahead2)),
      ),
      AutoMovieEngineVector3.scale(left, lateral),
    );
    // The shaft from the tip to the grip, turned onto the world's tip-to-hand
    // line by the shortest arc (the swing of a swing-twist decomposition,
    // Dobrowolski 2015, arXiv:1506.05481, section 2.1), then turned about
    // that line so the thumb's side points as near up as it can: the
    // handshake grip, the sweep made by the wrist side to side and never by
    // rolling it.
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(hand, tip),
    );
    const swung: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
      shaft,
      line,
    );
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    function across(v: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(line, AutoMovieEngineVector3.dot(v, line)),
      );
    }
    const turned: IAutoMovieVector3 = across(
      AutoMovieEngineQuaternion.rotateVector(swung, thumb),
    );
    const above: IAutoMovieVector3 = across(up);
    const roll: number = Math.atan2(
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.cross(turned, above),
        line,
      ),
      AutoMovieEngineVector3.dot(turned, above),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(line)(
          (roll * 180) / Math.PI,
        ),
        swung,
      ),
    );
    return {
      position: AutoMovieEngineVector3.subtract(
        tip,
        AutoMovieEngineQuaternion.rotateVector(rotation, tipLocal),
      ),
      rotation,
    };
  }
  const duration: number = p.duration;
  const limb: TrajectoryArmGoalLimb = side === "left" ? "leftArm" : "rightArm";

  const channels: readonly AutoMovieMotionHumanChannel[] = [
    limb,
    side === "left" ? "leftHand" : "rightHand",
  ];
  const under: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );

  // The sweep takes the hold of the cane over for its span, so the hand
  // it drives shows that hold's grip, the fingers the hand held the cane
  // with as the sweep was entered: a held object's hand keeps its grip
  // across actions (contacts.md, "Held objects"), as the violin's bow
  // hand writes its hold's fingers (`bowViolin`). The carrier's own
  // fingers would open the grip as the overlay comes in.
  const hold: IAutoMovieMotionPropHold = humanHeldHold(context, held);
  const grip: IAutoMovieMotionHumanPosture["joints"] = hold.fingers ?? {};

  const holding: ReturnType<typeof HumanWornItem.prepareHolding> =
    HumanWornItem.prepareHolding(body, side, held);
  const elbow: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side, 0.2);
  const place: ReturnType<typeof HumanHand.preparePlace> =
    HumanHand.preparePlace(body, side, "grip");
  // The held hand is driven only under a grip on its prop, which keeps
  // the cane in it through the sweep and leaves it held after.
  const posture: IAutoMovieMotionHumanActionPlan.Read = (
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const base: IAutoMovieMotionHumanPosture = carrier.posture(t);
    const target: IAutoMovieMotionHumanArmTarget.ITarget = holding(
      elbow(base),
    )(frameAt(t, base));
    const arm: IAutoMovieHumanLimbGoal = {
      ...place(target.point, target.rotation),
      bend: target.bend,
    };
    return {
      ...base,
      joints: { ...base.joints, ...grip },
      limbs:
        side === "left"
          ? { ...base.limbs, leftArm: arm }
          : { ...base.limbs, rightArm: arm },
    };
  };
  const goals: IAutoMovieMotionHumanActionPlan = {
    ...under,
    events: touches.map(
      (
        touch: IHumanCaneSweepTouchesTouch,
        n: number,
      ): IAutoMovieMotionEvent => ({
        name: `touch${n + 1}`,
        time: touch.time,
      }),
    ),
    contacts: [...under.contacts, humanHeldGrip(held)],
    holds: [hold],
    channels,
    enteredChannels: channels,
    posture,
    preparePosture: (requested): IAutoMovieMotionHumanActionPlan.Read =>
      channels.some((channel) => requested.includes(channel)) ? posture : carrier.posture,
  };
  return trajectoryArmGoal({
    context,
    plan: goals,
    side,
    span: { start: 0, ready, relax, end: duration },
  });
}
