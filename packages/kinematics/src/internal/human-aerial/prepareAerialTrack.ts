import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult as Result,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IAerialClock } from "./IAerialClock";
import type { IAerialInput } from "./IAerialInput";
import { aerialBounds } from "./aerialBounds";
import { aerialFeet } from "./aerialFeet";
import { aerialKeys } from "./aerialKeys";
import { aerialPosture } from "./aerialPosture";
import { aerialStance } from "./aerialStance";
import { aerialSwing } from "./aerialSwing";
import { prepareAerialCarriage } from "./prepareAerialCarriage";
import { prepareAerialCourse } from "./prepareAerialCourse";
import { prepareAerialLegs } from "./prepareAerialLegs";
import { prepareAerialRest } from "./prepareAerialRest";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Carry a body off its feet, through the air and onto what takes it.
 *
 * The push and the landing are stances that meet the flight in place, velocity
 * and spin. In the air the mass centre flies the course, the joints follow the
 * declared shapes and the feet go from the one stance to the other. No limb is
 * fitted here: the feet are goals, exact under a contact and `along` a way in
 * the air, for the solve of the whole body.
 */
export function prepareAerialTrack(
  clock: IAerialClock,
  rig: IRig,
  action: IHumanAction,
  entered: readonly IAutoMovieJointPose[],
  station?: IAerialInput["station"],
  enteredBones?: IAutoMovieResolvedBones,
): Result<ISupportTrack, Finding, null> {
  const { row } = action;
  const { seconds } = clock;
  const fail = (field: string, reason: string, kind: string) =>
    motionFailure("motion.aerial", kind, row.action, "an ordered flight on the film clock", reason, ["props", field]);
  const bounds = aerialBounds(action, clock);
  if (!bounds.success) return bounds;
  const { times, push, flight, landing, start, release, touch, end, cut } = bounds.value;
  const course = prepareAerialCourse(clock);
  if (!course) return fail("launch", "The prepared flight is not representable.", "range");
  const rest = clock.rest && prepareAerialRest(clock.rest);
  if (rest && rest.stop === undefined &&
      V.distance(rest.at(end - touch).position, clock.exit.position) > Tolerance.FILM_SITE)
    return fail("end", "The body is still sinking into the mat when its landing ends.", "timing");
  const lift: number = flight?.type === "flight" ? flight.props.lift ?? 0 : 0;
  if (lift > 0 && (!rig.hipHeight || !push))
    return fail("lift", "Foot lift needs the launch legs and measured hip height.", "reference");
  const rise: number = lift * (rig.hipHeight ?? 0);

  const laid = aerialKeys(bounds.value, clock, row);
  if (!laid.success) return laid;
  const { instants } = laid.value;
  let { keys } = laid.value;
  const legs: boolean = keys.length > 0;
  const swing = push && push.props.arms !== false ? aerialSwing(entered) : undefined;
  if (swing && swing.release.some(({ bone }) => !rig.parents.has(bone)))
    return fail("arms", "The takeoff swing needs both shoulder joints.", "reference");
  if (swing && flight && !legs) keys = [
    { time: flight.props.start, posture: "entered", stop: true },
    { time: flight.props.end, posture: "entered", stop: true },
  ];
  const posture = keys.length
    ? aerialPosture(keys, instants, clock.entry, rig, entered, release, touch, swing?.release) : undefined;
  if (posture === null) return fail("keys", "The airborne posture could not be resolved.", "parameter");
  const carried = prepareAerialCarriage({ clock, course, rig, action: row.action, entered, posture, release, touch,
    authored: flight?.type === "flightFall" && !!posture && (posture.spin > 0 || !posture.neutral) });
  if (!carried.success) return carried;
  const { at: fly, centre } = carried.value;

  const knots: Set<number> = new Set([start, cut, release, touch, end, ...carried.value.times]);
  for (const time of Object.values(clock.anchors)) knots.add(release + time);
  if (posture) for (const time of posture.times) knots.add(time);
  if (rise > 0) knots.add(release + seconds / 2);
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const unbalanced: { start: number; end: number }[] = [];
  function append(track: ISupportTrack, from: number, to: number): void {
    for (const time of track.knots) knots.add(time);
    for (const contact of track.contacts)
      if (contact.start <= cut) contacts.push({ ...contact, end: Math.min(contact.end, cut) });
    for (const footfall of track.footfalls) if (footfall.filmSecond <= cut) footfalls.push(footfall);
    // The body falls into its launch, and out of its arrival.
    unbalanced.push({ start: from, end: to });
  }

  let takeoff: ISupportTrack | undefined;
  let recovery: ISupportTrack | undefined;
  let free: ReturnType<typeof prepareAerialLegs> | undefined;
  if (push || (landing && !rest)) {
    const { resolve, skeleton } = rig;
    if (!skeleton || !resolve) return fail("feet", "Foot contact needs the articulated skeleton.", "reference");
    const bones = enteredBones ?? resolve({ skeleton: skeleton.id, root: null, joints: [...entered] });
    if (push) {
      const feet = aerialFeet(clock, row, push, rig, bones, station);
      if (!feet.success) return feet;
      const stance = aerialStance({ clock, row, part: push, times, start, end: release, feet: feet.value, swing,
        flown: { ...fly(release, false), centre: centre(release) } });
      if (!stance.success) return stance;
      takeoff = stance.value;
      append(takeoff, start, release);
    }
    if (landing && !rest) {
      const feet = aerialFeet(clock, row, landing, rig, bones, station);
      if (!feet.success) return feet;
      const stance = aerialStance({ clock, row, part: landing, times, start: touch, end, feet: feet.value,
        flown: { ...fly(touch, true), centre: centre(touch) } });
      if (!stance.success) return stance;
      recovery = stance.value;
      append(recovery, touch, end);
    }
    if (flight) {
      const shapes = legs && posture ? posture.times.filter((time) => time > release && time < touch) : [];
      const posed = (time: number): IAutoMovieResolvedBones => {
        if (!posture) return bones;
        const joints = new Map(entered.map((joint) => [joint.bone, joint]));
        for (const joint of posture.read(time, time === touch).joints) joints.set(joint.bone, joint);
        return resolve({ skeleton: skeleton.id, root: null, joints: [...joints.values()] });
      };
      free = prepareAerialLegs({ release, touch, rise, posed,
        shaped: shapes.length ? { first: shapes[0]!, last: shapes[shapes.length - 1]! } : undefined,
        left: takeoff?.at(release, true), taken: recovery?.at(touch, false) });
    }
  }
  if (clock.rest && rest && touch < cut) {
    if (rest.stop !== undefined && touch + rest.stop < cut) knots.add(touch + rest.stop);
    const { bearing } = clock.rest;
    if (bearing) contacts.push({
      performer: row.performer, action: row.action, part: bearing.part, kind: "lie",
      start: touch, end: cut, support: bearing.support, counterpart: null,
    });
  }

  function at(second: number, left: boolean): ITravelPose {
    const time: number = Math.min(cut, Math.max(second, start));
    if (takeoff && (time < release || (time === release && left))) return takeoff.at(time, left);
    const landed: boolean = time > touch || (time === touch && (!left || !flight));
    const joints = posture?.read(landed ? touch : time, landed || left).joints ?? [];
    if (landed && rest) {
      const { position, velocity } = rest.at(time - touch);
      return { root: { position, rotation: clock.exit.rotation }, velocity, angularVelocity: ZERO, joints, limbs: {} };
    }
    if (landed && recovery) return { ...recovery.at(time, left), joints };
    const state = fly(Math.min(touch, Math.max(release, time)), left);
    return { ...state, joints, limbs: free?.(time, state.root) ?? {} };
  }
  return { success: true, value: {
    // Water bears a body as air does: without a contact.
    airborne: flight ? [{ start: release, end: clock.rest?.law.type === "water" ? end : touch }] : undefined,
    at, contacts, footfalls, unbalanced, knots: [...knots].filter((time) => time <= cut).sort((a, b) => a - b),
  } };
}
