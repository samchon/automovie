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
import { prepareGive } from "./prepareGive";

export function prepareIntercept(
  { timing }: IPerformanceSnapshot,
  reader: Reader,
  request: IInterceptBinding,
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
    : receiver.type === "grip" && receiver.side ? [receiver.side] : [];
  if (!sides.length)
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
  const offset = prepareGive(clock, ball, flight.velocity);
  if (!offset) return motionFailure("motion.intercept", "range", prop, "representable travel to rest",
    "The measured incoming velocity and give exceed the position range.");
  const centre: Vector = Rigid.preparePoint(ball)(sphere.centre);
  const lateral: Vector = Q.rotateVector(actor.root.rotation, { x: 1, y: 0, z: 0 });
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  let custody: Reader.ICustody | undefined;
  for (const side of sides) {
    const hand = side === "left" ? "leftHand" : "rightHand";
    const elbow = Index[side === "left" ? "leftLowerArm" : "rightLowerArm"];
    const palm: "palmLeft" | "palmRight" = side === "left" ? "palmLeft" : "palmRight";
    const site = receiver.type === "palms" ? palm : side === "left" ? "gripLeft" : "gripRight";
    const material = rig.sites.get(site);
    const wrist = entered.bones[Index[hand]];
    const joint = actor.bones[elbow];
    if (!material || material.bone !== hand || !wrist || !joint)
      return motionFailure("motion.intercept", "reference", site, "a measured hand site, wrist and elbow",
        "The requested hand has no posed receiving surface.", ["receiver"]);
    if (reader.custody.some((item) => item.carrier === performer && item.bone === hand &&
        item.interval.end > start && item.interval.start < terminal) ||
        reader.contacts.some((item) => item.performer === performer && item.part === hand &&
          item.end > start && item.start < terminal))
      return motionFailure("motion.intercept", "conflict", hand, "a free receiving hand",
        "The receiving hand is already in contact.", ["receiver"]);
    let target: Frame;
    if (receiver.type === "palms") {
      const normal: Vector = side === "left" ? V.scale(lateral, -1) : lateral;
      const position: Vector = V.addScaled(centre, normal, -sphere.radius);
      // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:124-175,
      // test/animation/runtime/ik_aim_job_tests.cc:157-190,449-525. Aim the
      // palm inward and align its finger tangent with the reach from the elbow.
      const pole: Vector = V.subtract(position, Rigid.preparePoint(actor.root)(joint.worldPosition));
      const length: number = V.length(V.cross(normal, pole));
      if (!(length > 0 && length < Infinity && V.dot(V.subtract(centre, position), normal) > 0))
        return motionFailure("motion.intercept", "reach", hand, "a transverse palm direction",
          "The palm offset or its tangent cannot be resolved from the sphere and elbow.");
      target = { position, rotation: Rotation.aimPlane(
        { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, normal, pole, 0,
      ) };
    } else {
      const handle = props?.sites.get(prop)?.get("grip");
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
    const travel: Vector = offset(secured);
    for (const axis of ["x", "y", "z"] as const)
      if (!(Math.abs(to.position[axis]) + Math.abs(travel[axis]) <= Number.MAX_VALUE &&
          Math.abs(target.position[axis]) + Math.abs(travel[axis]) <= Number.MAX_VALUE))
        return motionFailure("motion.intercept", "range", hand, "representable hand travel",
          "The measured hand offset and give exceed the position range.");
    const approach = prepareRigidPath([{ time: start, pose: from }, { time: caught, pose: to }]);
    if (!approach) return motionFailure("motion.intercept", "timing", action, "a positive approach",
      "The receiving wrist cannot arrive before it starts.");
    arms.push({
      performer, action, start, end: terminal, limb: side === "left" ? "leftArm" : "rightArm",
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
          bend: Rigid.preparePoint(owner.root)(middle.worldPosition),
          ...(filmSecond >= caught && { contact: material.frame.position }),
        } };
      },
    });
    contacts.push({
      performer, action, part: hand, kind: "grip", counterpart: prop, start: caught, end: terminal,
      ...(receiver.type === "palms" && { region: palm }),
      support: { kind: "prop", subject: prop, ...(receiver.type === "grip" && { point: "grip" }) },
    });
    custody ??= { prop, carrier: performer, site, bone: hand, moving: false,
      interval: { start: caught, end: terminal }, frame: Rigid.prepareRelative(target)(ball) };
  }
  return { success: true, value: {
    arms, contacts, custody: custody!,
    placed(id, { filmSecond, side }) {
      if (id !== prop || filmSecond < caught || filmSecond > terminal ||
          (filmSecond === caught && side === "left") || (filmSecond === terminal && side === "right")) return null;
      return { position: V.add(ball.position, offset(filmSecond)), rotation: { ...ball.rotation } };
    },
  } };
}
