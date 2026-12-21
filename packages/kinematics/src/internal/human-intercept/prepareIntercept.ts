import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import type { IInterceptBinding } from "./IInterceptBinding";
import type { IInterceptPlan } from "./IInterceptPlan";
import type { IPairedRelease } from "./IPairedRelease";
import { prepareGive } from "./prepareGive";

export function prepareIntercept(
  { timing }: IPerformanceSnapshot,
  reader: Reader,
  request: IInterceptBinding,
  relay?: IPairedRelease,
): IAutoMovieResult<IInterceptPlan, IAutoMovieCompilerFinding, null> {
  const { performer, action, part, clock, start, terminal } = request;
  const { against, prop, after, receiver } = part.props;
  const { caught, secured } = clock;
  const calls = timing.calls.filter((call) => timing.performers[call.index] === against.performer &&
    call.action === against.action);
  const releases = reader.interactions.filter((item) => item.kind === "release" &&
    item.actor === against.performer && item.actionIndex === calls[0]?.ordinal && item.object === prop);
  const event: Reader.IInteraction | undefined = releases[0];
  const props = retainedPropsOf(reader);
  const path = event && props?.releases?.get(event.id);
  const sphere = path?.launch.sphere;
  if (calls.length !== 1 || releases.length !== 1 || !event?.velocity || !path ||
      path.launch.prop !== prop || !sphere || !(reader.interval.start <= event.filmSecond &&
        event.filmSecond < caught && secured <= terminal && terminal < Infinity))
    return motionFailure("motion.intercept", "reference", prop, "one retained launch and a complete give",
      "The named action cannot supply the receiver's flight.", ["against"]);
  if (after !== undefined && typeof after !== "number" && !(caught <= path.end))
    return motionFailure("motion.intercept", "timing", prop, "a crossing on the first free leg",
      "The incoming trajectory ended before the requested plane.", ["after"]);
  if (reader.custody.some((hold) => hold.prop === prop && hold.interval.end > event.filmSecond))
    return motionFailure("motion.intercept", "conflict", prop, "a free flight followed by one catch",
      "Another hold already controls the released prop.");
  const sides: readonly AutoMovieHumanSide[] = receiver.type === "palms" ? ["left", "right"]
    : receiver.type === "surface" ? receiver.sides : receiver.side ? [receiver.side] : [];
  if (!sides.length || new Set(sides).size !== sides.length)
    return motionFailure("motion.intercept", "service", receiver.type, "paired palms or a specified grip hand",
      "This receiver needs another contact law or a first-hand reach solve.", ["receiver"]);
  const rig = rigsOf(reader)?.get(performer);
  const entry: ReturnType<Reader["read"]> = reader.read({ filmSecond: start });
  if (!entry.success) return entry;
  const incoming: ReturnType<Reader["read"]> = reader.read({ filmSecond: caught, side: "left" });
  if (!incoming.success) return incoming;
  const entered = entry.value.performers.find((subject) => subject.id === performer);
  const actor = incoming.value.performers.find((subject) => subject.id === performer);
  const flight = incoming.value.flights.find((item) => item.prop === prop)?.state;
  if (!rig || !entered?.bones || !actor?.bones || !flight?.rotation)
    return motionFailure("motion.intercept", "reference", performer, "a posed receiver and incoming flight",
      "The approach or the incoming limit has no measured frame.");
  const ball: Frame = { position: flight.position, rotation: flight.rotation };
  const centre: Vector = Rigid.preparePoint(ball)(sphere.centre);
  const forward = Q.rotateVector(actor.root.rotation, { x: 0, y: 0, z: 1 });
  // Reserve half the forward clearance for the receiver's body. For
  // constant braking the distance is half the incoming speed times the
  // active interval. Hold at rest for any remaining settling time.
  const clearance = V.dot(V.subtract(centre, actor.root.position), forward) - sphere.radius;
  const closing = -V.dot(flight.velocity, forward);
  let depth = clearance;
  const lateral: Vector = Q.rotateVector(actor.root.rotation, { x: 1, y: 0, z: 0 });
  const registrations: { hand: string; to: Frame; target: Frame }[] = [];
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  let custody: Reader.ICustody | undefined;
  for (const side of sides) {
    const hand = side === "left" ? "leftHand" : "rightHand";
    const elbow = Index[side === "left" ? "leftLowerArm" : "rightLowerArm"];
    const palm: "palmLeft" | "palmRight" = side === "left" ? "palmLeft" : "palmRight";
    const site = receiver.type === "grip" ? side === "left" ? "gripLeft" : "gripRight"
      : receiver.type === "pocket" ? hand : palm;
    const glove = receiver.type === "pocket" ? receiver.target : undefined;
    const worn = glove && props?.declarations.find((item) => item.id === glove.prop)?.worn;
    const pocket = glove?.site === undefined ? worn?.offset : props?.sites.get(glove.prop)?.get(glove.site);
    const material = !glove ? rig.sites.get(site)
      : worn?.subject === performer && worn.bone === hand && pocket ? {
        bone: hand, frame: glove.site ? Rigid.prepareCompose(worn.offset)(pocket) : worn.offset,
      } : undefined;
    const wrist = entered.bones[Index[hand]];
    const joint = actor.bones[elbow];
    if (!material || material.bone !== hand || !wrist || !joint)
      return motionFailure("motion.intercept", "reference", site, "a measured hand site, wrist and elbow",
        "The requested hand has no posed receiving surface.", ["receiver"]);
    if (reader.custody.some((item) => item.carrier === performer && item.bone === hand && item.prop !== glove?.prop &&
        item.interval.end > start && item.interval.start < terminal) ||
        reader.contacts.some((item) => item.performer === performer && item.part === hand &&
          item.end > start && item.start < terminal))
      return motionFailure("motion.intercept", "conflict", hand, "a free receiving hand",
        "The receiving hand is already in contact.", ["receiver"]);
    let target: Frame;
    const handle = receiver.type === "grip" ? props?.sites.get(prop)?.get("grip") : undefined;
    if (receiver.type !== "grip" || (handle && V.equals(handle.position, sphere.centre))) {
      const normal: Vector = side === "left" ? V.scale(lateral, -1) : lateral;
      const position: Vector = handle ? centre : V.addScaled(centre, normal, -sphere.radius);
      // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:124-175,
      // test/animation/runtime/ik_aim_job_tests.cc:157-190,449-525. Aim the
      // palm inward and align its finger tangent with the reach from the elbow.
      let pole: Vector = V.subtract(position, Rigid.preparePoint(actor.root)(joint.worldPosition));
      const length: number = V.length(V.cross(normal, pole));
      if (!(length > 0 && length < Infinity && (handle || V.dot(V.subtract(centre, position), normal) > 0)))
        return motionFailure("motion.intercept", "reach", hand, "a transverse palm direction",
          "The palm offset or its tangent cannot be resolved from the sphere and elbow.");
      // The pocket extends past the palm. Split its tangent between
      // the reach and the receiver's heading. A centred grip on a sphere
      // has no preferred roll, so align its finger axis with the reach.
      if (glove) pole = V.addScaled(pole, forward, length);
      const tangent = handle ? { x: side === "left" ? -1 : 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 };
      // A subsequent paired throw already fixes the palm tangent. Register
      // it at catch so the sphere never rotates relative to its carrier.
      const onwardPalm = relay?.marks[0]?.[side];
      if (onwardPalm && !(V.distance(normal, Q.rotateVector(onwardPalm.rotation, { x: 0, y: 1, z: 0 })) <= 1e-8))
        return motionFailure("motion.intercept", "reach", hand, "a stable receiving axis",
          "The returning throw turns away from the incoming grip.");
      target = { position, rotation: onwardPalm?.rotation ?? Rotation.aimPlane(
        { x: 0, y: 1, z: 0 }, tangent, normal, pole, 0,
      ) };
    } else {
      if (!handle) return motionFailure("motion.intercept", "reference", prop, "the prop's measured grip",
        "The one-hand catch has no oriented handle.", ["receiver"]);
      target = Rigid.prepareCompose(ball)(handle);
    }
    // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
    // math/test/rigid_transform_test.cc:446-514. Freeze both registrations
    // at contact. Only the common translation changes during the give.
    const from: Frame = Rigid.prepareCompose(entered.root)({
      position: wrist.worldPosition, rotation: wrist.worldRotation,
    });
    const to: Frame = Rigid.prepareParent(material.frame)(target);
    // Reserve the measured wrist-to-contact span as the hand turns,
    // including any worn pocket. Both wrists share one braking profile.
    depth = Math.min(depth, clearance - V.length(material.frame.position));
    registrations.push({ hand, to, target });
    const approach = prepareRigidPath([{ time: start, pose: from }, { time: caught, pose: to }]);
    if (!approach) return motionFailure("motion.intercept", "timing", action, "a positive approach",
      "The receiving wrist cannot arrive before it starts.");
    const bend = relay && prepareRigidPath([
      { time: secured, pose: Rigid.prepareCompose(actor.root)(Rigid.bone(joint)) },
      ...relay.marks.map((mark) => ({ time: mark.time, pose: side === "left" ? mark.leftPole : mark.rightPole }))]);
    arms.push({
      performer, action, start, end: terminal, limb: side === "left" ? "leftArm" : "rightArm",
      freeArm: {
        arrival: caught, release: terminal,
        base: (instant) => instant.filmSecond === start ? entered : actor,
      },
      at({ filmSecond }, owner) {
        // Preserve the entered joints even for a straight arm with no bend plane.
        if (filmSecond === start) return { success: true, value: null };
        const middle = owner.bones?.[elbow];
        if (!middle) return motionFailure("motion.intercept", "reference", hand, "a posed elbow",
          "The arm has no bend reference.");
        const pose: Frame = filmSecond < caught ? approach(filmSecond)
          : { position: V.add(to.position, offset(filmSecond)), rotation: to.rotation };
        return { success: true, value: {
          point: pose.position, rotation: pose.rotation, reach: "exact",
          bend: bend && filmSecond >= secured ? bend(filmSecond).position : Rigid.preparePoint(owner.root)(middle.worldPosition),
          ...(filmSecond >= caught && { contact: material.frame.position }),
        } };
      },
    });
    contacts.push({
      performer, action, part: hand, kind: receiver.type === "surface" ? "bear" : "grip",
      counterpart: prop, start: caught, end: receiver.type === "surface" ? secured : terminal,
      ...((receiver.type === "palms" || receiver.type === "surface") && { region: palm }),
      support: { kind: "prop", subject: prop, ...(receiver.type === "grip" && { point: "grip" }) },
    });
    if (receiver.type !== "surface") custody ??= { prop, carrier: performer, site, bone: hand, moving: false,
      interval: { start: caught, end: terminal }, frame: Rigid.prepareRelative(glove ? to : target)(ball) };
  }
  if (closing > 0 && !(depth > 0)) return motionFailure("motion.intercept", "reach", prop,
    "a meeting ahead of the receiving wrists", "The incoming sphere has passed the available receiving space.");
  const give = prepareGive(clock, ball, flight.velocity, closing > 0 ? depth / closing : undefined);
  if (!give) return motionFailure("motion.intercept", "range", prop, "representable travel to rest",
    "The measured incoming velocity and give exceed the position range.");
  const travel = give(secured);
  const onward = relay && prepareRigidPath([
    { time: secured, pose: { position: V.add(ball.position, travel), rotation: ball.rotation } },
    ...relay.marks.map((mark) => ({ time: mark.time, pose: mark.ball })),
  ]);
  const offset = onward ? (time: number) => time < secured ? give(time)
    : V.subtract(onward(time).position, ball.position) : give;
  for (const { hand, to, target } of registrations)
    for (const axis of ["x", "y", "z"] as const)
      if (!(Math.abs(to.position[axis]) + Math.abs(travel[axis]) <= Number.MAX_VALUE &&
          Math.abs(target.position[axis]) + Math.abs(travel[axis]) <= Number.MAX_VALUE))
        return motionFailure("motion.intercept", "range", hand, "representable hand travel",
          "The measured hand offset and give exceed the position range.");
  return { success: true, value: {
    arms, contacts, custody,
    placed(id, { filmSecond, side }) {
      if (receiver.type === "surface" && (filmSecond > secured ||
          (filmSecond === secured && side !== "left" && secured < terminal))) return null;
      if (id !== prop || filmSecond < caught || filmSecond > terminal ||
          (filmSecond === caught && side === "left") ||
          (filmSecond === terminal && (relay ? side !== "left" : side === "right"))) return null;
      if (onward && filmSecond >= secured) return structuredClone(onward(filmSecond));
      return { position: V.add(ball.position, offset(filmSecond)), rotation: { ...ball.rotation } };
    },
  } };
}
