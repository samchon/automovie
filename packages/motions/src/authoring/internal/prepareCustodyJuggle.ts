import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyJuggledBeat,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCustodyGrip } from "../../internal/prop-custody/humanCustodyGrip";
import type { IHumanBeneathLimbKey } from "../../internal/prepared-tracks/IHumanBeneathLimbKey";
import { prepareHumanBeneathLimbTrack } from "../../internal/prepared-tracks/prepareHumanBeneathLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../../internal/prepared-track-sampling/prepareLayPreparedLimb";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { measureCustodyJuggle } from "../../internal/prop-custody/measureCustodyJuggle";
import { portableHumanPropSphere } from "../../internal/prop-contact/portableHumanPropSphere";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

/** Bind the periodic schedule to the balls, palms and ballistic releases. */
export function prepareCustodyJuggle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IJuggle<Instant>,
  velocity: (origin: IAutoMovieVector3, aim: IAutoMovieVector3, seconds: number) => IAutoMovieVector3,
): IAutoMovieMotionHumanPreparedPart {
  const lead: AutoMovieHumanSide = props.lead ?? "right";
  const schedule = measureCustodyJuggle(props, lead);
  if (!schedule.success) throw new AutoMovieMotionHumanRefusal(schedule);
  if (props.props.length !== schedule.props || new Set(props.props).size !== schedule.props)
    refuse("props", props.props.length, `the pattern needs ${schedule.props} distinct props`, "stage that many props");
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.end;
  if (start + schedule.duration > end)
    refuse("phases", end, "the last juggling event falls after the action ends", "lengthen the action through the last catch");

  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftHand", "rightHand"])(
    entry.pose,
  );
  const live = prepareHumanFramePoint({
    origin: entry.posture.root,
    yaw: entry.posture.yaw,
  });
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(UP)(entry.posture.yaw),
    { x: 0, y: 0, z: 1 },
  );
  const scale: number = body.measure.stature;
  const hands: Record<AutoMovieHumanSide, IHand> = {
    left: hand("left"),
    right: hand("right"),
  };
  const instants: readonly IBeat[] = schedule.beats.map((beat) => ({
    beat,
    release: start + beat.release,
    caught: beat.catch === undefined ? undefined : start + beat.catch,
  }));
  for (const { beat, release, caught } of instants) {
    if (release !== 0) key(hands[beat.from], release, hands[beat.from].release);
    if (caught !== undefined) key(hands[beat.to], caught, hands[beat.to].catch);
  }
  const beneath = prepareHumanBeneath(context);
  const tracks: IAutoMovieMotionHumanPreparedLimb[] = [];
  const displayed: Record<AutoMovieHumanSide, (t: number) => IAutoMovieRigidTransform> = {
    left: prepareHandRead("left"),
    right: prepareHandRead("right"),
  };
  const balls: (IBall | undefined)[] = props.props.map(() => undefined);
  const events: IAutoMovieMotionEvent[] = [];
  const launches: IAutoMovieMotionPropLaunch[] = [];
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
  const holds: IAutoMovieMotionHumanPreparedHold[] = [];
  const intervals: Record<AutoMovieHumanSide, [number, number][]> = {
    left: [],
    right: [],
  };

  for (const [index, { beat, release, caught }] of instants.entries()) {
    const from: IHand = hands[beat.from];
    const to: IHand = hands[beat.to];
    const ball: IBall = balls[beat.prop] ?? initial(beat.prop, beat.from);
    balls[beat.prop] = ball;
    const air: number = beat.catch === undefined
      ? Math.sqrt(8 * beat.height / AutoMovieEngineGravity.STANDARD)
      : beat.catch - beat.release;
    const released: IAutoMovieRigidTransform = displayed[beat.from](release);
    const centre: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(released)(
        ball.centreFromWrist,
      );
    const receiving: IAutoMovieRigidTransform = caught === undefined
      ? { position: to.catch, rotation: to.rotation }
      : displayed[beat.to](caught);
    const target: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(receiving)(
        AutoMovieEngineVector3.add(
          to.palm,
          AutoMovieEngineVector3.scale(to.normal, ball.sphere.radius),
        ),
      );
    const propOffset: IAutoMovieVector3 =
      AutoMovieEngineQuaternion.rotateVector(ball.rotation, ball.sphere.centre);
    const launch: IAutoMovieMotionPropLaunch = {
      prop: ball.name,
      time: release,
      point: AutoMovieEngineVector3.subtract(centre, propOffset),
      velocity: velocity(centre, target, air),
      rotation: ball.rotation,
      aim: { point: target, duration: air },
      sphere: ball.sphere,
      touching: [beat.from],
    };
    events.push({ name: `throw${index + 1}`, time: release });
    launches.push(launch);
    const heldSince: number = ball.released ? ball.heldSince : from.until;
    intervals[beat.from].push([heldSince, release]);
    from.until = release;
    if (release > heldSince)
      contacts.push(humanCustodyGrip(beat.from, ball.name, heldSince / end, release / end));
    ball.released = true;
    if (caught === undefined) {
      delete ball.caughtBy;
      continue;
    }
    events.push({ name: `catch${index + 1}`, time: caught });
    holds.push({
      prop: ball.name,
      side: beat.to,
      start: caught / end,
      caught: {
        launch,
        handContactStart: context.offset + Math.max(release, caught - schedule.beat / 4),
        matches(frame: IAutoMovieRigidTransform): boolean {
          const origin: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            target,
            propOffset,
          );
          return AutoMovieEngineVector3.distance(frame.position, origin) <= AutoMovieEngineFilmTolerance.SITE;
        },
      },
    });
    ball.heldSince = caught;
    ball.caughtBy = beat.to;
    ball.centreFromWrist = AutoMovieEngineRigidTransform.prepareLocalPoint(receiving)(target);
  }

  // A finite run may leave some balls in hand. A cascade with more balls
  // than hands must declare enough terminal drops to close with one per hand.
  for (const ball of balls) {
    if (ball?.caughtBy === undefined) continue;
    const { caughtBy, heldSince, name } = ball;
    intervals[caughtBy].push([heldSince, end]);
    if (heldSince < end)
      contacts.push(humanCustodyGrip(caughtBy, name, heldSince / end, 1));
  }
  for (const side of SIDES) {
    const spans: readonly [number, number][] = intervals[side].sort(
      (a, b) => a[0] - b[0],
    );
    let vacant: number = 0;
    for (const [from, to] of spans) {
      if (from < vacant)
        refuse("drops", props.drops, `the ${side} hand is occupied at ${from} s`, "drop a terminal throw or change the pattern length");
      vacant = to;
    }
  }

  const margin: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
  return prepareHumanPart({
    tracks,
    contacts,
    holds,
    launches,
    defaults: [margin.use],
    events: events.sort((a, b) => a.time - b.time),
    flights: launches.length,
  });

  function prepareHandRead(side: AutoMovieHumanSide): (t: number) => IAutoMovieRigidTransform {
    const wrist = humanFrameScope.prepareLink(body, `${side}Hand`);
    const keys: IHumanBeneathLimbKey[] = hands[side].keys;
    if (keys.length === 1) return (t) => wrist(beneath(t));
    const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanBeneathLimbTrack(context, {
      limb: `${side}Arm`, start: 0, end, command: "Custody.juggle",
    })(keys.sort((a, b) => a.time - b.time));
    tracks.push(track);
    const lay = prepareLayPreparedLimb(body, track);
    return (t) => wrist(lay(t, [], beneath(t)));
  }

  function hand(side: AutoMovieHumanSide): IHand {
    const bone = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const { point: palm, normal } = HumanHand.prepareOffset(body, side, "palm")();
    const rotation: IAutoMovieQuaternion = HumanHand.prepareRotation(side)({
      fingers: forward,
      palm: UP,
    });
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      palm,
    );
    // Stock juggle's provisional shoulder-width slots and 20% inward/outward
    // split (exercise/internal/juggle.ts). Both palms work at one height.
    const x: number = (side === "left" ? 1 : -1) * 0.11 * scale;
    const place = (out: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        live({ x: x * out, y: 0.58 * scale, z: 0.22 * scale }),
        offset,
      );
    return {
      wrist: { position: bone.worldPosition, rotation: bone.worldRotation },
      palm,
      normal,
      rotation,
      release: place(0.8),
      catch: place(1.2),
      bend: live({ x: x * 2, y: 0.48 * scale, z: 0.08 * scale }),
      keys: [
        {
          type: "stop",
          time: 0,
          point: bone.worldPosition,
          rotation: bone.worldRotation,
        },
      ],
      until: 0,
    };
  }

  function key(hand: IHand, time: number, point: IAutoMovieVector3): void {
    hand.keys.push({
      type: "stop",
      time,
      point,
      rotation: hand.rotation,
      bend: hand.bend,
    });
  }

  function initial(index: number, side: AutoMovieHumanSide): IBall {
    const name: string = props.props[index]!;
    const reader: IAutoMovieMotionHumanPropReader = context.prop(name);
    const holder = reader.holderAt?.(entry.time);
    const sphere = portableHumanPropSphere(reader.prop);
    if (sphere === undefined || (
      entry.holds[side] !== name &&
      (holder?.subject !== context.subject || holder.side !== side)
    ))
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance", axis: `props[${index}]`, value: name,
        reason: `${name} must be a portable sphere staged in the ${side} hand`,
        fix: "give the throwing hand a sphere for this first-release slot",
      });
    const frame: IAutoMovieRigidTransform = reader.frame(entry.time);
    return {
      name,
      rotation: frame.rotation,
      sphere: { radius: sphere.radius, centre: sphere.transform.position },
      centreFromWrist: AutoMovieEngineRigidTransform.prepareLocalPoint(hands[side].wrist)(
        AutoMovieEngineRigidTransform.preparePoint(frame)(
          sphere.transform.position,
        ),
      ),
      heldSince: 0,
      released: false,
    };
  }
}

interface IHand {
  wrist: IAutoMovieRigidTransform;
  palm: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  release: IAutoMovieVector3;
  catch: IAutoMovieVector3;
  bend: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  keys: IHumanBeneathLimbKey[];
  until: number;
}

interface IBall {
  name: string;
  rotation: IAutoMovieQuaternion;
  sphere: IAutoMovieMotionPropLaunch.ISphere;
  centreFromWrist: IAutoMovieVector3;
  heldSince: number;
  released: boolean;
  caughtBy?: AutoMovieHumanSide;
}

/** One booked throw and its catch on the full action clock. */
interface IBeat {
  beat: IAutoMovieMotionHumanCustodyJuggledBeat;
  release: number;
  caught: number | undefined;
}

/** Refuse an infeasible input before publishing the schedule. */
function refuse(axis: string, value: unknown, reason: string, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
