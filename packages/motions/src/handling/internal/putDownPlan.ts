import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionInterval } from "../../compose/internal/AutoMovieMotionInterval";
import { courseArmGoal } from "../../compose/internal/courseArmGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { HumanCarriedHand } from "./HumanCarriedHand";
import { HumanGrip } from "./HumanGrip";
import { HumanPrehension } from "./HumanPrehension";
import { admitPutDown } from "./admitPutDown";
import { pickUp } from "./pickUp";
import { putDown } from "./putDown";
import { putDownTarget } from "./putDownTarget";
import { putDownTravel } from "./putDownTravel";
import { putDownWrist } from "./putDownWrist";

/*
 * Plan a put down.
 * Parameter input: The action's context.
 * Parameter aperture: Offset from the seat to the opening, world metres, when the
 * registered aperture law shares this planner.
 * Parameter route: Optional waypoint offsets in metres from the seating frame.
 * Returns: The plan.
 * When no destination is named, the placing wrist lies
 * beyond the arm's reach, or a socket placement's grasp cannot lay its socket
 * on the receiver.
 */
export function putDownPlan(
  input: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  aperture?: IAutoMovieVector3,
  route?: putDownTravel.IRoute,
): IAutoMovieMotionHumanActionPlan {
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.Placement> =
    { ...input, params: admitPutDown(input.params) };
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const body: IAutoMovieMotionHumanBody = context.body;
  const held: IAutoMovieMotionHumanPosture = context.entry.posture;

  const {
    hand,
    offset,
    bend,
    on,
    onto,
    attitude,
    chosen,
  }: putDownWrist.IWrist = putDownWrist(context, side, body, held);

  // The arm keeps the configuration it carried the prop in.
  const reference: IAutoMovieHumanLimbReference = HumanLimbFit.reference(
    context.entry.pose,
    side === "left" ? "leftArm" : "rightArm",
  );
  const rotation: IAutoMovieQuaternion = chosen.rotation;
  const place: IAutoMovieVector3 = chosen.point;

  // A socket placement is a contact task: the source socket must remain
  // on the receiver when the wrist cannot retain the whole attitude.
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
    onto?.via === undefined
      ? undefined
      : StrikingHeld.of(context, side, context.params.prop, {
          tip: onto.via,
        });
  const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
    point: AutoMovieEngineVector3.add(
      place,
      AutoMovieEngineQuaternion.rotateVector(
        rotation,
        HumanHand.offset(body, side, "grip").point,
      ),
    ),
    rotation,
  };
  const constraint: IAutoMovieHumanLimbGoal | undefined =
    tool === undefined
      ? undefined
      : StrikingHeld.goal(context, tool, frame, 0, bend);
  // The carried prop's origin is a hard task point throughout placement and
  // opening. Keeping the wrist position alone lets a fitted rotation swing
  // the offset origin off the mark. A requested attitude also holds a point a
  // hand's length along the prop's up axis.
  const placementLimits: IAutoMovieHumanEffectorPointLimit[] = [];
  if (on === undefined && onto === undefined) {
    placementLimits.push({
      contact: offset.position,
      bound: StrikingRoll.MISS,
    });
    if (attitude !== undefined)
      placementLimits.push({
        contact: AutoMovieEngineVector3.add(
          offset.position,
          AutoMovieEngineQuaternion.rotateVector(offset.rotation, {
            x: 0,
            y: body.measure.hand,
            z: 0,
          }),
        ),
        bound: StrikingRoll.MISS,
      });
  }
  const mouth: IAutoMovieVector3 | undefined =
    aperture === undefined
      ? undefined
      : AutoMovieEngineVector3.add(place, aperture);
  if (aperture !== undefined) {
    const targets: readonly IAutoMovieVector3[] =
      route === undefined
        ? [aperture]
        : [...route.approach, aperture, ...route.insertion];
    for (const target of targets) {
      pickUp.reachable(
        context,
        side,
        AutoMovieEngineVector3.add(place, target),
      );
      if (tool !== undefined)
        StrikingRoll.reachable(
          context,
          tool,
          { ...frame, point: AutoMovieEngineVector3.add(frame.point, target) },
          0,
          held,
          "take the prop by a grasp that aligns with the aperture",
        );
    }
  }

  // Timing: carry down, open, return.
  const hanging: IAutoMovieMotionHumanPosture["limbs"] = { ...held.limbs };
  delete hanging[side === "left" ? "leftArm" : "rightArm"];
  const handBones: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([`${side}Hand`]);
  const home: IAutoMovieResolvedBone = poseBones(
    body,
    resolveHumanPosture.seeded(
      body,
      { ...held, limbs: hanging },
      undefined,
      {},
      undefined,
      handBones,
    ).pose,
    undefined,
    handBones,
  ).get(`${side}Hand`)!;
  const travel: putDownTravel.ITravel = putDownTravel(
    context,
    { position: hand.worldPosition, rotation: hand.worldRotation },
    { position: place, rotation },
    { position: home.worldPosition, rotation: home.worldRotation },
    putDown.SETBACK,
    mouth,
    route,
  );
  const down: number = travel.carry.duration;
  const back: number = travel.retreat.duration;
  const duration: number = down + putDown.OPEN + back;
  // Over a carrier, a receiver this performer carries (a holster on the
  // hips of a rider rounding a marker) is still in the bone it rides, and
  // the hand's goal rides that bone (`HumanCarriedHand.over`), so its
  // world track is not the placement's: only a receiver in the world must
  // keep a constant-velocity track.
  const ridden: boolean =
    context.carrier !== undefined &&
    onto !== undefined &&
    HumanCarriedHand.riding(context, onto.prop) !== undefined;
  const displacement: ((seconds: number) => IAutoMovieVector3) | undefined =
    ridden ? undefined : putDownTarget.translation(context, duration, aperture);
  if (tool !== undefined && displacement === undefined)
    StrikingRoll.reachable(
      context,
      tool,
      frame,
      0,
      held,
      "take the prop by a grasp that places its socket on the receiver",
    );
  pickUp.reachable(
    context,
    side,
    displacement === undefined
      ? place
      : AutoMovieEngineVector3.add(place, displacement(down)),
  );
  if (displacement !== undefined)
    pickUp.reachable(
      context,
      side,
      AutoMovieEngineVector3.add(place, displacement(down + putDown.OPEN)),
    );
  const closed: IAutoMovieMotionHumanPosture["joints"] = HumanGrip.fingers(
    context.entry.pose,
    side,
  );
  const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHand.shape(
    side,
    "flat",
  );
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHand.shape(
    side,
    "relaxed",
  );
  const openAt: ReturnType<typeof HumanPrehension.prepareShape> =
    HumanPrehension.prepareShape(
      { entry: closed, open: flat, closed: flat },
      1,
    );
  const returnShape: ReturnType<typeof HumanPrehension.prepareShape> =
    HumanPrehension.prepareShape(
      { entry: flat, open: relaxed, closed: relaxed },
      1,
    );
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const part: IAutoMovieMotionHumanContactWindow["part"] =
    side === "left" ? "leftHand" : "rightHand";
  const plan: IAutoMovieMotionHumanActionPlan = {
    duration,
    events: [
      ...(travel.aperture === undefined
        ? []
        : [{ name: "aperture", share: travel.aperture / duration }]),
      { name: "placed", share: down / duration },
      { name: "release", share: (down + putDown.OPEN) / duration },
    ],
    contacts: [
      // Each foot keeps the contact the entry has it in, on the frame it
      // bears on: a seated body's hanging foot is planted on no floor.
      ...context.entry.supports
        .filter(
          (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            s.part === "leftFoot" || s.part === "rightFoot",
        )
        .map(
          (
            s: IAutoMovieMotionHumanEntryState.ISupport,
          ): IAutoMovieMotionHumanContactWindow => ({
            part: s.part,
            kind: "plant",
            from: 0,
            to: 1,
            support: s.support,
          }),
        ),
      {
        part,
        kind: "grip",
        from: 0,
        to: down / duration,
        support: { kind: "prop", subject: context.params.prop },
      },
    ],
    ...(onto === undefined
      ? {}
      : {
          mounts: [
            {
              prop: context.params.prop,
              onto: onto.prop,
              point: onto.point,
              from: down / duration,
              // Set exactly on its seat, its own `via` socket on the
              // receiving one; the hand brings it there.
              offset: putDownTarget.seated(context),
            },
          ],
        }),
    ...(on === undefined || onto !== undefined
      ? {}
      : {
          wears: [
            {
              prop: context.params.prop,
              bone: on.bone,
              from: down / duration,
            },
          ],
        }),
    contact: down,
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      const t: number = Math.min(duration, Math.max(0, seconds));
      let wrist: IAutoMovieVector3;
      let turned: IAutoMovieQuaternion;
      let digits: IAutoMovieMotionHumanPosture["joints"];
      if (t <= down) {
        wrist = travel.carry.wrist(t);
        turned = travel.carry.turn(t);
        digits = closed;
      } else if (t <= down + putDown.OPEN) {
        wrist = place;
        turned = rotation;
        digits = openAt((t - down) / putDown.OPEN);
      } else {
        const r: number = t - down - putDown.OPEN;
        wrist = travel.retreat.wrist(back - r);
        turned = travel.retreat.turn(back - r);
        digits = returnShape(r / back);
      }
      // Ease the receiver's displacement in and out while matching its velocity through opening.
      if (displacement !== undefined) {
        const follow: number =
          t <= down
            ? AutoMovieMotionInterval.progress(0, down, t)
            : t <= down + putDown.OPEN
              ? 1
              : 1 -
                AutoMovieMotionInterval.progress(duration - back, duration, t);
        wrist = AutoMovieEngineVector3.add(
          wrist,
          AutoMovieEngineVector3.scale(displacement(t), follow),
        );
      }
      return {
        ...held,
        joints: { ...held.joints, ...digits },
        limbs: {
          ...held.limbs,
          [limb]: {
            point: wrist,
            rotation: turned,
            bend,
            reference,
            ...(constraint === undefined ||
            (displacement === undefined && t > down)
              ? placementLimits.length === 0 ||
                t < down ||
                t > down + putDown.OPEN
                ? {}
                : { limits: placementLimits }
              : {
                  contact: constraint.contact,
                  limits: constraint.limits,
                }),
            ...(t <= down + (displacement === undefined ? 0 : putDown.OPEN)
              ? { planted: true }
              : {}),
          },
        },
      };
    },
  };
  if (displacement !== undefined)
    putDownTarget.checkContact(context, plan.posture(down), side, offset, down);
  // A placement that stays where it is laid is planned as one admitted
  // course of the arm (`courseArmGoal`), as the pick up's reach is: the
  // carry from the arm the entry shows to the placing arm, the hold on the
  // placing frame while the fingers open, and the return to the hanging
  // arm. The carry and the return are the planner's joint-space
  // transports, so the forearm's twist and the wrist go continuously
  // between two arms the body can take, never through a world attitude
  // the forearm's twist range cannot follow (a slerped attitude switched
  // the twist between its range's ends), and never through a goal with no
  // attitude, which the limb fit reads as an untwisted forearm. A receiver
  // that moves and an aperture's insertion keep their tracked goals.
  if (
    context.carrier === undefined &&
    displacement === undefined &&
    mouth === undefined
  )
    return courseArmGoal({
      context,
      plan,
      side,
      span: {
        start: 0,
        ready: down,
        relax: down + putDown.OPEN,
        end: duration,
      },
      // Read past its end, the arm keeps the angles its return ended
      // with, never a fresh fit of the hanging goal on another branch.
      after: "angles",
    });
  // Over a carrier the carrier keeps the body: the hand's work alone, its
  // goal riding the bone the target rides (a holster on the hips).
  if (context.carrier !== undefined)
    return HumanCarriedHand.over(
      plan,
      context,
      side,
      context.params.on?.bone ??
        (onto === undefined
          ? undefined
          : HumanCarriedHand.riding(context, onto.prop)),
    );
  return plan;
}
