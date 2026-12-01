import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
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
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { HumanCarriedHand } from "./HumanCarriedHand";
import { humanGripFingers } from "../../compose/internal/humanGripFingers";
import { HumanPrehension } from "./HumanPrehension";
import { admitPutDown } from "./admitPutDown";
import { humanReachStance } from "./humanReachStance";
import { pickUpAdjust } from "./pickUpAdjust";
import { pickUpPosture } from "./pickUpPosture";
import { putDown } from "./putDown";
import { putDownTravel } from "./putDownTravel";
import { putDownWrist } from "./putDownWrist";
import { humanLimbReference } from "../../posture/internal/humanLimbReference";
import { putDownTargetCheckContact } from "../../compose/internal/putDownTargetCheckContact";
import { putDownTargetSeated } from "../../compose/internal/putDownTargetSeated";
import { putDownTargetTranslation } from "../../compose/internal/putDownTargetTranslation";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * Plan a put down.
 * Parameter input: The action's context.
 * Parameter aperture: Offset from the seat to the opening, world metres, when the
 * registered aperture law shares this planner.
 * Parameter route: Optional waypoint offsets in metres from the seating frame.
 * Parameter rested: How far from its socket, world metres, a prop set through
 * an opening rests (`putDownAperture`), the seating frame then lying there; on
 * the socket when absent.
 * Returns: The plan.
 * When no destination is named, the placing wrist lies
 * beyond the arm's reach, or a socket placement's grasp cannot lay its socket
 * on the receiver.
 */
export function putDownPlan(
  input: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  aperture?: IAutoMovieVector3,
  route?: putDownTravel.IRoute,
  rested?: IAutoMovieVector3,
): IAutoMovieMotionHumanActionPlan {
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDownPlacement> =
    { ...input, params: admitPutDown(input.params) };
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const body: IAutoMovieMotionHumanBody = context.body;
  const held: IAutoMovieMotionHumanPosture = context.entry.posture;

  // The hanging hand the return ends on.
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const hanging: IAutoMovieMotionHumanPosture["limbs"] = { ...held.limbs };
  delete hanging[limb];
  const handBone: `${AutoMovieHumanSide}Hand` = `${side}Hand`;
  const handBones: readonly AutoMovieHumanoidBone[] = [handBone];
  const home: IAutoMovieResolvedBone = poseBones(
    body,
    resolveHumanPosture(
      body,
      { ...held, limbs: hanging }, { requested: handBones },
    ).pose,
    handBones,
  )[AutoMovieEngineBoneIndex[handBone]]!;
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
  // (`humanReachStance`), read at the placement and along an aperture's
  // passage, the route the hand keeps between its stops, whose transports
  // bow out between them; the hand is then laid from that body, which may
  // rest the prop at another heading or the elbow on another hint. Over a
  // carrier the carrier keeps the body.
  const first: putDownWrist.IWrist = putDownWrist(
    context,
    side,
    body,
    held,
    rested,
  );
  const stance: pickUpPosture.IStance | null =
    context.carrier === undefined
      ? humanReachStance(
          context,
          side,
          first.chosen.rotation,
          putDownStops(first.chosen.point, travelOf(first)),
        )
      : null;
  const bottom: IAutoMovieMotionHumanPosture = stance?.posture ?? held;
  const laid: putDownWrist.IWrist =
    stance === null ? first : putDownWrist(context, side, body, bottom, rested);
  const { offset, bend, on, onto, attitude, chosen }: putDownWrist.IWrist =
    laid;

  // The arm keeps the configuration it carried the prop in.
  const reference: IAutoMovieHumanLimbReference = humanLimbReference(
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
  // The second the fingers have opened and the hand lets go.
  const opened: number = down + putDown.OPEN;
  const duration: number = opened + back;
  const free: number = travel.free === undefined ? down : travel.free.carry;
  for (const target of targets) {
    pickUpPosture.reachable(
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
    ridden ? undefined : putDownTargetTranslation(context, duration, aperture);
  if (tool !== undefined && displacement === undefined)
    StrikingRoll.reachable(
      context,
      tool,
      frame,
      0,
      bottom,
      "take the prop by a grasp that places its socket on the receiver",
    );
  pickUpPosture.reachable(
    context,
    side,
    displacement === undefined
      ? place
      : AutoMovieEngineVector3.add(place, displacement(down)),
    bottom,
  );
  if (displacement !== undefined)
    pickUpPosture.reachable(
      context,
      side,
      AutoMovieEngineVector3.add(place, displacement(opened)),
      bottom,
    );
  // The stance is taken over the carry the arm moves freely in, to the
  // placement or to an aperture passage's first stop, held through the
  // placement or the passage, and left over the free return, on the pick
  // up's minimum-jerk share (`pickUpAdjust.plants`).
  const rising: number =
    travel.free === undefined ? opened : duration - travel.free.retreat;
  const leaving: number = duration - rising;
  const stood: (
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture =
    stance === null
      ? (): IAutoMovieMotionHumanPosture => held
      : (
          t: number,
          projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieMotionHumanPosture =>
          stance.at(
            t < free
              ? AutoMovieEngineMotionSampling.minimumJerkShare(t / free)
              : t < rising
                ? 1
                : 1 -
                  AutoMovieEngineMotionSampling.minimumJerkShare(
                    (t - rising) / leaving,
                  ),
            projection,
          );
  // The carry's and the return's progress, and the hand's key.
  const carried: ReturnType<typeof prepareMotionIntervalProgress> =
    prepareMotionIntervalProgress(0, down);
  const returned: ReturnType<typeof prepareMotionIntervalProgress> =
    prepareMotionIntervalProgress(duration - back, duration);
  const planted: number = displacement === undefined ? down : opened;
  const closed: IAutoMovieMotionHumanPosture["joints"] = humanGripFingers(
    context.entry.pose,
    side,
  );
  const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "flat",
  );
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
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
  const part: IAutoMovieMotionHumanContactWindow["part"] =
    side === "left" ? "leftHand" : "rightHand";
  // The entry's feet, and the first support each foot bears on, read once.
  const feet: IAutoMovieMotionHumanEntryState.ISupport[] = [];
  let leftBears: IAutoMovieMotionHumanEntryState.ISupport | undefined;
  let rightBears: IAutoMovieMotionHumanEntryState.ISupport | undefined;
  for (const s of context.entry.supports) {
    if (s.part === "leftFoot") {
      feet.push(s);
      leftBears ??= s;
    } else if (s.part === "rightFoot") {
      feet.push(s);
      rightBears ??= s;
    }
  }
  const plan: IAutoMovieMotionHumanActionPlan = {
    duration,
    events: [
      ...(travel.aperture === undefined
        ? []
        : [{ name: "aperture", share: travel.aperture / duration }]),
      { name: "placed", share: down / duration },
      { name: "release", share: opened / duration },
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
            leaving,
            1,
            {
              leftFoot: leftBears?.support,
              rightFoot: rightBears?.support,
            },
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
              // receiving one, or where it rests from the socket; the hand
              // brings it there.
              offset: putDownTargetSeated(context, rested),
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
    contact: "placed",
    posture: (
      t: number,
      _channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const read: number = Math.min(duration, Math.max(0, t));
      const standing: IAutoMovieMotionHumanPosture = stood(read, projection);
      let wrist: IAutoMovieVector3;
      let turned: IAutoMovieQuaternion;
      let digits: IAutoMovieMotionHumanPosture["joints"];
      if (read < down) {
        wrist = travel.carry.wrist(read);
        turned = travel.carry.turn(read);
        digits = closed;
      } else if (read < opened) {
        wrist = place;
        turned = rotation;
        digits = openAt((read - down) / putDown.OPEN);
      } else {
        const r: number = read - down - putDown.OPEN;
        wrist = travel.retreat.wrist(back - r);
        turned = travel.retreat.turn(back - r);
        digits = returnShape(r / back);
      }
      // Ease the receiver's displacement in and out while matching its velocity through opening.
      if (displacement !== undefined) {
        const follow: number =
          read < down
            ? carried(read)
            : read < opened
              ? 1
              : 1 - returned(read);
        wrist = AutoMovieEngineVector3.add(
          wrist,
          AutoMovieEngineVector3.scale(displacement(read), follow),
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
            (displacement === undefined && down <= read)
              ? placementLimits.length === 0 || read < down || opened <= read
                ? {}
                : { limits: placementLimits }
              : {
                  contact: constraint.contact,
                  limits: constraint.limits,
                }),
            ...(read < planted ? { planted: true } : {}),
          },
        },
      };
    },
  };
  if (displacement !== undefined)
    putDownTargetCheckContact(context, plan.posture(down), side, offset, down);
  // A placement that stays where it is laid is planned as one admitted
  // trajectory of the arm (`trajectoryArmGoal`), as the pick up's reach is: the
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
    return trajectoryArmGoal({
      context,
      plan,
      side,
      span: {
        start: 0,
        ready: down,
        relax: opened,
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
  // back. A receiver that moves keeps the whole trajectory tracked.
  if (context.carrier === undefined && mouth !== undefined)
    return trajectoryArmGoal({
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
 * The wrist's stops a put down's stance is read at (`humanReachStance`): along an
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
 * its first stop to the seat (`humanReachStance`): enough that the passage's
 * minimum-jerk transports between stops are read between their ends.
 */
const PASSAGE: number = 16;
