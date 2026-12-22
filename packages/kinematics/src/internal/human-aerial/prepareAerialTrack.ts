import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryOutwardIntervalOperations as Outward,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IAerialClock } from "./IAerialClock";
import type { IAerialInput } from "./IAerialInput";
import { aerialFeet } from "./aerialFeet";
import { aerialFootSpeed } from "./aerialFootSpeed";
import { aerialMassHistory } from "./aerialMassHistory";
import { aerialPosture } from "./aerialPosture";
import { aerialStance } from "./aerialStance";
import { aerialSwing } from "./aerialSwing";
import { prepareAerialCourse } from "./prepareAerialCourse";
import { prepareAerialRest } from "./prepareAerialRest";
import { prepareAerialTurn } from "./prepareAerialTurn";

type Feet = NonNullable<ReturnType<typeof aerialFeet>["value"]>;

export function prepareAerialTrack(
  clock: IAerialClock,
  rig: IRig,
  action: IHumanAction,
  entered: readonly IAutoMovieJointPose[],
  station?: IAerialInput["station"],
  enteredBones?: IAutoMovieResolvedBones,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { parts, row } = action;
  const { entry, origin, exit, seconds } = clock;
  const course = prepareAerialCourse(clock);
  const rest = clock.rest && prepareAerialRest(clock.rest);
  const { start, end: cut } = row.interval;
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const end = times.get("end");
  const push = parts.find((p) => p.type === "flightTakeoff");
  const flight = parts.find((p) => p.type === "flight" || p.type === "flightFall");
  const landing = parts.find((p) => p.type === "flightLand");
  const release = flight ? times.get(flight.props.start) : start;
  const touch = flight ? times.get(flight.props.end) : start;
  const fail = (field: string, reason: string, kind: string = "timing") =>
    motionFailure("motion.aerial", kind, row.action, "an ordered flight on the film clock", reason, ["props", field]);
  if (end === undefined || release === undefined || touch === undefined ||
      !(start <= cut && cut <= end && start <= release && release <= touch && touch <= end) ||
      (flight && !(release < touch)) || (push && times.get(push.props.start) !== start) ||
      (landing && (times.get(landing.props.end) !== end || times.get(landing.props.time) !== touch)))
    return fail("time", "The action is missing a push, flight or landing boundary.");
  // Adding a film origin rounds both endpoints. Certify via outward intervals
  // that the placed endpoints enclose the prepared duration.
  function lasts(from: number, to: number, duration: number): boolean {
    const interval = Outward.addOutwardIntervals(
      Outward.pointOutwardInterval(to),
      Outward.encloseOutwardInterval(-from, -from),
    );
    const slack = Outward.addOutwardIntervals(
      Outward.encloseOutwardInterval(interval[0] - Number.EPSILON * Math.abs(from), interval[1] + Number.EPSILON * Math.abs(to)),
      Outward.encloseOutwardInterval(-duration, -duration),
    );
    return slack[0] <= Number.EPSILON * duration && slack[1] >= -Number.EPSILON * duration;
  }
  const pushValid =
    clock.pushSeconds === undefined ||
    (() => {
      const pushInterval = Outward.addOutwardIntervals(
        Outward.pointOutwardInterval(release),
        Outward.encloseOutwardInterval(-start, -start),
      );
      return (
        pushInterval[0] - Number.EPSILON * Math.abs(start) <= clock.pushSeconds &&
        clock.pushSeconds <= pushInterval[1] + Number.EPSILON * Math.abs(release)
      );
    })();
  if (!lasts(release, touch, seconds) || !pushValid)
    return fail("end", "The placed clock changes the duration of the prepared trajectory.");
  if (flight?.type === "flightFall" && flight.props.open !== undefined) {
    const open = times.get(flight.props.open);
    if (open === undefined || !lasts(release, open, clock.anchors.deploy!))
      return fail("open", "The placed clock opens the canopy away from its height.");
  }
  if (!course) return fail("launch", "The prepared flight is not representable.", "range");
  if (rest && rest.stop === undefined && !(V.distance(rest.at(end - touch).position, exit.position) <= Tolerance.FILM_SITE))
    return fail("end", "The body is still sinking into the mat when its landing ends.");
  const knots: Set<number> = new Set([start, cut, release, touch, end]);
  for (const time of Object.values(clock.anchors)) knots.add(release + time);
  const props = flight?.type === "flight" ? flight.props : undefined;
  const lift: number = props?.lift ?? 0;
  if (!(lift >= 0 && lift <= Number.MAX_VALUE)) return fail("lift", "Invalid hip height share.", "range");
  if (lift && (!rig.hipHeight || !push)) return fail("lift", "Foot lift needs the launch legs and measured hip height.", "reference");
  const rise: number = lift * (rig.hipHeight ?? 0);
  if (lift && !(rise > 0 && rise < rig.hipHeight!)) return fail("lift", "The lift cannot clear the hip.", "range");
  if (lift) knots.add(release + seconds / 2);
  const instants: Reader.IAnchor[] = [...row.instants];
  const swing = push && push.props.arms !== false ? aerialSwing(entered) : undefined;
  if (swing && swing.release.some(({ bone }) => !rig.parents.has(bone)))
    return fail("arms", "The takeoff swing needs both shoulder joints.", "reference");
  let keys: readonly Base.ISupportKey<string>[] | undefined = flight?.type === "flightFall" ? flight.props.keys : undefined;
  if (props?.shape) {
    const close = props.closed === undefined ? release + clock.anchors.closed! : times.get(props.closed);
    const open = props.open === undefined ? release + clock.anchors.opened! : times.get(props.open);
    if (close === undefined || open === undefined || !(release < close && close < open && open < touch))
      return fail("closed", "The held posture must fit inside the flight.");
    instants.push({ name: "closed", filmSecond: close }, { name: "opened", filmSecond: open });
    keys = [
      { time: props.start, posture: "entered", stop: true },
      { time: "closed", posture: props.shape, stop: true },
      { time: "opened", posture: props.shape, stop: true },
      { time: props.end, posture: "entered", stop: true },
    ];
  }
  if (props?.arrival) {
    const { shape: { joints }, held } = props.arrival;
    const arriving: number = touch - held;
    const before = keys?.slice(0, -1) ?? [{ time: props.start, posture: "entered", stop: true }];
    const last = instants.find(({ name }) => name === before.at(-1)!.time)!.filmSecond;
    if (!(held > 0 && last < arriving)) return fail("arrival", "The arrival shape must be reached after the flight's earlier postures.");
    instants.push({ name: "arriving", filmSecond: arriving });
    keys = [
      ...before,
      { time: "arriving", posture: { joints }, stop: true },
      { time: props.end, posture: { joints }, stop: true },
    ];
  }
  const legs = !!keys?.length;
  if (swing && flight && !legs) keys = [
    { time: flight.props.start, posture: "entered", stop: true },
    { time: flight.props.end, posture: "entered", stop: true },
  ];
  const { turns } = clock;
  const turning = !!turns && (turns.somersaults !== 0 || turns.twists !== 0);
  const releaseJoints: IAutoMovieJointPose[] = [...(swing?.release ?? [])];
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  let bones = enteredBones;
  let takeoff: NonNullable<ReturnType<typeof aerialStance>["value"]> | undefined;
  let recovery: ISupportTrack | undefined;
  let laid: Feet | undefined, landed: Feet | undefined;
  let footSpeed: ISupportTrack["footSpeed"];
  const free: ((root: Vector, u: number, limbs: ITravelPose["limbs"]) => void)[] = [];
  function append(track: ISupportTrack): void {
    for (const t of track.knots) knots.add(t);
    for (const contact of track.contacts)
      if (contact.start <= cut) contacts.push({ ...contact, end: Math.min(contact.end, cut) });
    for (const footfall of track.footfalls) if (footfall.filmSecond <= cut) footfalls.push(footfall);
  }
  if (push || landing || flight?.type === "flightFall" || props?.landing === "feet") {
    if (!rig.skeleton || !rig.resolve) return fail("feet", "Foot contact needs the articulated skeleton.", "reference");
    bones ??= rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
    if (!landing && (flight?.type === "flightFall" || props?.landing === "feet")) {
      for (const name of ["soleLeft", "soleRight"]) {
        const sole = rigSite(rig, bones, name);
        if (!sole || !(Math.abs(Q.rotateVector(exit.rotation, sole.position).y) <= Tolerance.FILM_SITE))
          return fail("feet", "The measured soles do not meet the landing plane.", "support");
      }
    }
    if (landing && !rest) {
      const feet = aerialFeet(clock, row, landing, rig, bones, station);
      if (!feet.success) return feet;
      landed = feet.value;
    }
    if (push) {
      const feet = aerialFeet(clock, row, push, rig, bones, station);
      if (!feet.success) return feet;
      laid = feet.value;
      for (const foot of laid.feet) {
        // A marked foot lands on its mark, any other one under the body as it stood.
        const mark = landing?.props.target?.[foot.side] && landed?.feet.find(({ side }) => side === foot.side);
        if (!foot.heel && !rise && !mark && V.distance(origin, entry.position) === 0) continue;
        if (legs || turning) {
          if (rise) return fail("shape", "A held shape and a separate foot lift need a coupled fit.", "service");
          // A travelling launch leaves the leg angled back about the ball.
          // Carry that fit into the release key before computing its inertia.
          const limb = foot.side === "left" ? "leftLeg" : "rightLeg";
          const fit = prepareLimbFit(rig, limb);
          if (!fit) return fail("feet", "The release leg needs a measured chain.", "reference");
          const { frame, socket } = foot.pivot;
          const idle: boolean = push.props.feet === (foot.side === "left" ? "right" : "left");
          const released = fit({ ...entry, position: origin },
            { skeleton: rig.skeleton.id, root: null, joints: [...entered] }, bones, {
              point: frame.position, rotation: frame.rotation, bend: V.add(origin, foot.pole),
              reach: idle ? "along" : "exact", contact: idle ? undefined : socket,
            }, row.action);
          if (!released.success) return { ...released, value: null };
          for (const j of released.value.pose.joints)
            if (j.bone.startsWith(foot.side) && /Leg|Foot/.test(j.bone)) releaseJoints.push(j);
          continue;
        }
        const from: Frame = foot.pivot.frame;
        const to: Frame = (mark || foot).flat.frame;
        const offset = V.prepareLerp(V.subtract(from.position, origin),
          V.subtract(to.position, mark ? exit.position : entry.position));
        const turn = Q.prepareSlerp(from.rotation, to.rotation);
        free.push((root, u, limbs) => {
          const share: number = Unit.smoothstep(u);
          const point: Vector = V.add(root, offset(share));
          point.y += rise * Unit.smoothstep(2 * Math.min(u, 1 - u));
          limbs[`${foot.side}Leg`] = { point, rotation: turn(share), bend: V.add(root, foot.pole),
            reach: "exact", planted: false };
        });
      }
    }
  }
  const posture = keys?.length ? aerialPosture(keys, instants, entry, rig, entered, release, touch, releaseJoints) : undefined;
  if (keys?.length && !posture) return fail("keys", "The airborne posture could not be resolved.", "service");
  if (posture) for (const t of posture.times) knots.add(t);
  let rotation: ReturnType<typeof prepareAerialTurn> | undefined;
  let history: ReturnType<typeof aerialMassHistory> = null;
  if (turning) {
    history = aerialMassHistory(rig, entered, posture ?? null, release, touch);
    if (!history) return fail("turns", "A turn needs the posed segment mass and inertia.", "reference");
    rotation = prepareAerialTurn(history, turns, entry.rotation, posture?.times ?? [release, touch]);
    for (const time of rotation.times) knots.add(time);
  }
  /** The body in the air as it leaves or meets a stance. Without a turn its root flies the course itself. */
  function flown(time: number, elapsed: number, left: boolean): Parameters<typeof aerialStance>[0]["flown"] {
    const { position, velocity } = course!(elapsed);
    if (rotation) {
      const turn = rotation.at(time);
      return {
        root: { position: V.add(position, turn.offset), rotation: turn.rotation },
        velocity: V.add(velocity, turn.velocity), angularVelocity: turn.angularVelocity, centre: history!(time).centre,
      };
    }
    const pose = posture?.read(time, left);
    return { root: { position, rotation: pose?.frame?.rotation ?? entry.rotation }, velocity,
      angularVelocity: pose?.angularVelocity ?? zero, centre: zero };
  }
  if (push && laid) {
    const stance = aerialStance({ clock, row, part: push, times, start, end: release, feet: laid, swing,
      flown: flown(release, 0, false) });
    if (!stance.success) return stance;
    takeoff = stance.value;
    append(takeoff);
  }
  if (clock.rest && rest && touch < cut) {
    if (rest.stop !== undefined && touch + rest.stop < cut) knots.add(touch + rest.stop);
    const { bearing } = clock.rest;
    if (bearing) contacts.push({
      performer: row.performer, action: row.action, part: bearing.part, kind: "lie",
      start: touch, end: cut, support: bearing.support, counterpart: null,
    });
  }
  if (bones) {
    if (posture && !rest) {
      const arrival = posture.read(touch, true);
      const arrivingRotation = rotation ? rotation.at(touch).rotation : arrival.frame?.rotation;
      if (!arrivingRotation || !(Q.angle(arrivingRotation, exit.rotation) <= Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD))
        return fail("keys", "The arriving posture changes the measured support frame.", "support");
      if (arrival.joints.some((j) => /Leg|Foot|Toes/.test(j.bone) || j.bone === "hips") && !props?.shape && props?.landing !== "hands")
        return fail("keys", "An articulated landing needs its posed sole datum at clock preparation.", "service");
    }
    if (landing && landed) {
      const stance = aerialStance({ clock, row, part: landing, times, start: touch, end, feet: landed,
        flown: flown(touch, seconds, true) });
      if (!stance.success) return stance;
      recovery = stance.value;
      append(recovery);
    }
    // The bound knows feet that stay where they were laid, not a trailing one, a mark or a sinking mat.
    const steady: boolean = !landing?.props.target && [push, landing].every((part) =>
      !part?.props.give && part?.props.feet !== "leftFirst" && part?.props.feet !== "rightFirst");
    if (!legs && !rotation && steady) footSpeed = aerialFootSpeed(clock, bones,
      laid && takeoff && { feet: laid.feet, lowest: takeoff.lowest }, release, touch, rise, start, cut);
  }
  function at(second: number, left: boolean): ITravelPose {
    const time: number = Math.min(cut, Math.max(second, start));
    if (takeoff && (time < release! || (time === release && left))) return takeoff.at(time, left);
    if (rest && (time > touch! || (time === touch && !left))) {
      const { position, velocity } = rest.at(time - touch!);
      return {
        root: { position, rotation: exit.rotation }, velocity, angularVelocity: zero,
        joints: posture ? posture.read(touch!, true).joints : [], limbs: {},
      };
    }
    if (recovery && (time > touch! || (time === touch && (!left || !flight)))) {
      const state = recovery.at(time, left);
      return posture ? { ...state, joints: posture.read(touch!, true).joints } : state;
    }
    const elapsed: number = time <= release! ? 0 : time >= touch! ? seconds : time - release!;
    const sample = course!(elapsed);
    const pose = posture?.read(time, left);
    const limbs: ITravelPose["limbs"] = {};
    if (rotation && time >= release! && time <= touch!) {
      const turn = rotation.at(time);
      return {
        root: { position: V.add(sample.position, turn.offset), rotation: turn.rotation },
        velocity: V.add(sample.velocity, turn.velocity), angularVelocity: turn.angularVelocity,
        joints: pose?.joints ?? [], limbs,
      };
    }
    for (const goal of free) goal(sample.position, elapsed / seconds, limbs);
    return { root: { position: sample.position, rotation: pose?.frame?.rotation ?? entry.rotation },
      velocity: sample.velocity, angularVelocity: pose?.angularVelocity ?? zero, joints: pose?.joints ?? [], limbs };
  }
  return { success: true, value: {
    // Water bears a body as air does: without a contact.
    airborne: flight ? [{ start: release, end: clock.rest?.law.type === "water" ? end : touch }] : undefined,
    at, contacts, footfalls, footSpeed, knots: [...knots].filter((t) => t <= cut).sort((a, b) => a - b),
  } };
}
