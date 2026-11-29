import {
  AutoMovieEngineMotionSampling,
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
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTouchStance } from "../../compose/internal/AutoMovieMotionHumanTouchStance";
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
import { pickUpAdjust } from "./pickUpAdjust";
import { pickUpPosture } from "./pickUpPosture";
import { pickUpPostureShoulder } from "./pickUpPostureShoulder";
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

  // The hanging hand the return ends on.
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
  // Carry down, open, return, from the entry's wrist to a laid wrist.
  function travelOf(wrist: putDownWrist.IWrist): putDownTravel.ITravel {
    return putDownTravel(
      context,
      {
        position: wrist.hand.worldPosition,
        rotation: wrist.hand.worldRotation,
      },
      { position: wrist.chosen.point, rotation: wrist.chosen.rotation },
      { position: home.worldPosition, rotation: home.worldRotation },
      putDown.SETBACK,
      aperture === undefined
        ? undefined
        : AutoMovieEngineVector3.add(wrist.chosen.point, aperture),
      route,
    );
  }

  // The body the hand places from: the entry's, or the entry stooped,
  // leaned, turned or stepped toward a placement its arm does not reach
  // (`putDownStance`), read at the placement and along an aperture's
  // passage, the route the hand keeps between its stops, whose transports
  // bow out between them; the hand is then laid from that body, which may
  // rest the prop at another heading or the elbow on another hint. Over a
  // carrier the carrier keeps the body.
  const first: putDownWrist.IWrist = putDownWrist(context, side, body, held);
  const stance: pickUpPosture.IStance | null =
    context.carrier === undefined
      ? putDownStance(
          context,
          side,
          first.chosen.rotation,
          putDownStops(first.chosen.point, travelOf(first)),
        )
      : null;
  const bottom: IAutoMovieMotionHumanPosture = stance?.posture ?? held;
  const laid: putDownWrist.IWrist =
    stance === null ? first : putDownWrist(context, side, body, bottom);
  const { offset, bend, on, onto, attitude, chosen }: putDownWrist.IWrist =
    laid;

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
  const targets: readonly IAutoMovieVector3[] =
    aperture === undefined
      ? []
      : route === undefined
        ? [aperture]
        : [...route.approach, aperture, ...route.insertion];

  const travel: putDownTravel.ITravel = travelOf(laid);
  const down: number = travel.carry.duration;
  const back: number = travel.retreat.duration;
  const duration: number = down + putDown.OPEN + back;
  const free: number = travel.free === undefined ? down : travel.free.carry;
  for (const target of targets) {
    pickUp.reachable(
      context,
      side,
      AutoMovieEngineVector3.add(place, target),
      bottom,
    );
    if (tool !== undefined)
      StrikingRoll.reachable(
        context,
        tool,
        { ...frame, point: AutoMovieEngineVector3.add(frame.point, target) },
        0,
        bottom,
        "take the prop by a grasp that aligns with the aperture",
      );
  }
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
      bottom,
      "take the prop by a grasp that places its socket on the receiver",
    );
  pickUp.reachable(
    context,
    side,
    displacement === undefined
      ? place
      : AutoMovieEngineVector3.add(place, displacement(down)),
    bottom,
  );
  if (displacement !== undefined)
    pickUp.reachable(
      context,
      side,
      AutoMovieEngineVector3.add(place, displacement(down + putDown.OPEN)),
      bottom,
    );
  // The stance is taken over the carry the arm moves freely in, to the
  // placement or to an aperture passage's first stop, held through the
  // placement or the passage, and left over the free return, on the pick
  // up's minimum-jerk share (`pickUpAdjust.plants`).
  const rising: number =
    travel.free === undefined
      ? down + putDown.OPEN
      : duration - travel.free.retreat;
  function stood(
    seconds: number,
    resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
  ): IAutoMovieMotionHumanPosture {
    if (stance === null) return held;
    return stance.at(
      seconds <= free
        ? AutoMovieEngineMotionSampling.minimumJerkShare(seconds / free)
        : seconds <= rising
          ? 1
          : 1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (seconds - rising) / (duration - rising),
            ),
      resolution,
      projection,
    );
  }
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
  const feet: IAutoMovieMotionHumanEntryState.ISupport[] =
    context.entry.supports.filter(
      (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        s.part === "leftFoot" || s.part === "rightFoot",
    );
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
      // bears on: a seated body's hanging foot is planted on no floor. A
      // stance's stepping foot leaves and lands on its own windows.
      ...(stance === null
        ? feet.map(
            (
              s: IAutoMovieMotionHumanEntryState.ISupport,
            ): IAutoMovieMotionHumanContactWindow => ({
              part: s.part,
              kind: "plant",
              from: 0,
              to: 1,
              support: s.support,
            }),
          )
        : pickUpAdjust.plants(
            stance,
            free,
            rising,
            duration - rising,
            1,
            new Map(
              feet.map(
                (
                  s: IAutoMovieMotionHumanEntryState.ISupport,
                ): [
                  IAutoMovieMotionHumanContactWindow["part"],
                  IAutoMovieMotionHumanContactWindow["support"],
                ] => [s.part, s.support],
              ),
            ),
          )),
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
    posture: (
      seconds: number,
      _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
      projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
    ): IAutoMovieMotionHumanPosture => {
      const t: number = Math.min(duration, Math.max(0, seconds));
      const standing: IAutoMovieMotionHumanPosture = stood(
        t,
        resolution,
        projection,
      );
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
        ...standing,
        joints: { ...standing.joints, ...digits },
        limbs: {
          ...standing.limbs,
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
  // that moves keeps its tracked goals.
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
  // An aperture's passage, from its first fixed stop through the opening to
  // the seat and back, is a route the hand keeps; the transports to that
  // stop and back from it are the planner's, as a placement's carry and
  // return are. Held to the transport's curve from the entry instead, the
  // hand left the arm's reach on the way to a front loader's door (the
  // washer, 23 mm at 0.72 s on f1) and passed through the neck on the way
  // back. A receiver that moves keeps the whole course tracked.
  if (context.carrier === undefined && mouth !== undefined)
    return courseArmGoal({
      context,
      plan,
      side,
      span:
        displacement === undefined
          ? {
              start: 0,
              ready: travel.free!.carry,
              relax: duration - travel.free!.retreat,
              end: duration,
            }
          : { start: 0, ready: 0, relax: duration, end: duration },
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

/*
 * The body a put down places from, chosen as a pick up chooses the body it
 * grasps from (`pickUpStance`): the entry's where its arm reaches every stop
 * of the placement (an aperture's stops and the seat, or the resting place),
 * else the entry lowered toward the farthest stop by the bend law's stoop or
 * squat, or a seated body leaned (`pickUpPosture.lowered`), then turned toward
 * it (`pickUpAdjust.turned`), then, from a standing body, one adjustment step
 * toward it (`pickUpAdjust.stepped`): the first of these from which the arm
 * reaches every stop. Whole-body reaching apportions the movement among the
 * legs, the trunk and the arm with the hand on its target (Sha and Thomas
 * 2011, arXiv:1108.1940), and the law's own refusal of a placement beyond the
 * arm asks the person to bend or step closer first.
 * Parameter context: The put down's context.
 * Parameter side: The placing arm.
 * Parameter rotation: The placing hand's world rotation, which every stop
 * keeps.
 * Parameter stops: The wrist's stops, world metres.
 * Returns: The stance, or null where the entry's arm reaches every stop; the
 * last stance tried where none reaches them all, which the placement's reach
 * checks then refuse.
 */
function putDownStance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.Placement>,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
  stops: readonly IAutoMovieVector3[],
): pickUpPosture.IStance | null {
  function reachesAll(posture: IAutoMovieMotionHumanPosture): boolean {
    const reaches: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean =
      pickUpPosture.reaches(context, side, posture);
    return stops.every((point: IAutoMovieVector3): boolean =>
      reaches({ point, rotation }),
    );
  }
  if (reachesAll(context.entry.posture)) return null;
  const shoulder: IAutoMovieVector3 = pickUpPostureShoulder(
    context,
    side,
    context.entry.posture,
  );
  let farthest: IAutoMovieVector3 = stops[0]!;
  for (const stop of stops)
    if (
      AutoMovieEngineVector3.distance(stop, shoulder) >
      AutoMovieEngineVector3.distance(farthest, shoulder)
    )
      farthest = stop;
  const standing: boolean = context.entry.base.kind === "standing";
  // The lowering brings the shoulder within the arm of the farthest stop,
  // then nearer by each of `NEARER`'s shares in turn while another stop is
  // still beyond: a route bowing away elsewhere asks a little more.
  const arm: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  function lowering(
    share: number,
  ): (grip: IAutoMovieVector3) => pickUpPosture.IStance {
    return (grip: IAutoMovieVector3): pickUpPosture.IStance =>
      pickUpPosture.lowered(context, side, grip, share * arm);
  }
  let stance: pickUpPosture.IStance | null = null;
  for (const share of NEARER) {
    const tried: pickUpPosture.IStance | null = standing
      ? (AutoMovieMotionHumanTouchStance.attempt(lowering(share), farthest) ??
        null)
      : lowering(share)(farthest);
    if (tried === null) break;
    stance = tried;
    if (reachesAll(stance.posture)) return stance;
  }
  const turned: pickUpPosture.IStance = pickUpAdjust.turned(
    context,
    side,
    farthest,
    stance ?? {
      posture: context.entry.posture,
      at: (): IAutoMovieMotionHumanPosture => context.entry.posture,
      lower: (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => posture,
    },
  );
  stance = turned;
  if (reachesAll(stance.posture) || !standing) return stance;
  return pickUpAdjust.stepped(context, side, farthest, stance) ?? stance;
}

/*
 * The wrist's stops a put down's stance is read at (`putDownStance`): along an
 * aperture's passage, from its first stop to the seat, at `PASSAGE` samples,
 * then the place itself.
 * Parameter place: The resting wrist, world metres.
 * Parameter travel: The placement's travel to it.
 * Returns: The stops, world metres.
 */
function putDownStops(
  place: IAutoMovieVector3,
  travel: putDownTravel.ITravel,
): IAutoMovieVector3[] {
  if (travel.free === undefined) return [place];
  const free: number = travel.free.carry;
  const down: number = travel.carry.duration;
  return [
    ...Array.from(
      { length: PASSAGE },
      (_: unknown, k: number): IAutoMovieVector3 =>
        travel.carry.wrist(free + ((down - free) * k) / PASSAGE),
    ),
    place,
  ];
}

/*
 * The samples of an aperture's passage a put down's stance is read at, from
 * its first stop to the seat (`putDownStance`): enough that the passage's
 * minimum-jerk transports between stops are read between their ends.
 */
const PASSAGE: number = 16;

/*
 * The shares of the arm's length the stance's lowering asks the shoulder to
 * come within of the farthest stop, in turn (`putDownStance`): the arm's own
 * length first, the bend law's reach, then nearer in steps a hand's depth or
 * less (provisional: chosen to the route's bow, read from no source).
 */
const NEARER: readonly number[] = [1, 0.95, 0.9, 0.85];
