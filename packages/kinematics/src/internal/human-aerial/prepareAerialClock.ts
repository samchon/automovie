import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryPolynomialRootsOperations as Roots,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import type { IAerialClock } from "./IAerialClock";
import type { IAerialInput } from "./IAerialInput";
import type { IAerialRest } from "./IAerialRest";
import { courseLaunch } from "./courseLaunch";
import { prepareAerialCourse } from "./prepareAerialCourse";
import { prepareAerialRest } from "./prepareAerialRest";

export function prepareAerialClock(
  input: IAerialInput,
): IAutoMovieResult<IAerialClock, Registry.IRelative<string>, null> {
  const { parts, entry, performer, station } = input;
  const push = parts.find((p) => p.type === "flightTakeoff");
  const flight = parts.find((p) => p.type === "flight" || p.type === "flightFall");
  const land = parts.find((p) => p.type === "flightLand");
  const glide = parts.find((p) => p.type === "glide" && p.props.on.type === "body");
  const bodyGlide = glide?.type === "glide" && glide.props.on.type === "body" ? glide.props.on : undefined;
  const zero: Vector = { x: 0, y: 0, z: 0 };
  function fail(field: string, reason: string, kind: string = "service") {
    return motionFailure("motion.aerial", kind, field, "one resolved aerial course", reason, ["props", field]);
  }
  if (parts.filter((p) => p.type === "flightTakeoff" || p.type === "flightLand" ||
      p.type === "flight" || p.type === "flightFall").length !== Number(!!push) + Number(!!land) + Number(!!flight))
    return fail("parts", "Successive flights require separate release states.");
  if (!flight) {
    if (push || !land || !input.velocity)
      return fail("velocity", "A landing needs the incoming flight velocity.", "reference");
    const incoming: Vector = input.velocity;
    if (!(incoming.y <= 0 && V.length(incoming) <= Number.MAX_VALUE))
      return fail("velocity", "The landing velocity must be descending or level.", "range");
    return { success: true, value: {
      seconds: 0, anchors: {}, entry, exit: entry, velocity: zero,
      origin: entry.position, launch: incoming, gravity: 0, impact: incoming,
      fastest: V.length(incoming),
    } };
  }
  if (push && (flight.type !== "flight" || push.props.time !== flight.props.start))
    return fail("time", "The push must end at the flight's release.", "timing");
  if (land && flight.props.end !== land.props.time)
    return fail("time", "Recovery must open at touchdown.", "timing");
  function target(value: Target): Frame | undefined {
    const resolved = resolveFrame({ id: performer ?? "", root: entry, bones: null, frames: [] }, value, (id, site) => {
      const frame: Frame | undefined = station?.(id, site);
      return frame ? { success: true, value: frame } :
        motionFailure("motion.aerial", "reference", id, "a stationary frame", "The target is unavailable.");
    });
    return resolved.success ? resolved.value : undefined;
  }
  const fall = flight.type === "flightFall" ? flight.props : undefined;
  const air = flight.type === "flight" ? flight.props : undefined;
  if (fall?.line) return fail("line", "Line tension needs a separate support law.");
  if ((fall?.open === undefined) !== (fall?.canopy === undefined))
    return fail("open", "A canopy and the instant it opens require each other.", "parameter");
  const bodyLanding = air?.landing === "body";
  if (air?.landing === "hands" || air?.arrival ||
      (bodyLanding && (!input.rig?.geometry || !input.rig.resolve || !input.rig.skeleton || !input.center)))
    return fail("landing", "The posed exterior at arrival is needed to time this contact.");
  if (air?.turns) {
    const { somersaults, twists = 0 } = air.turns;
    if (somersaults === "hipFirst")
      return fail("turns", "A hip-first arrival needs a posed ground-contact solve.");
    if (!Number.isFinite(somersaults) || !Number.isFinite(twists))
      return fail("turns", "The requested angular travel must be finite.", "range");
    if (!bodyLanding && (!Number.isInteger(somersaults) || !Number.isInteger(twists)))
      return fail("turns", "The entered support frame needs whole turns at touchdown.", "support");
  }
  const gravity: number = air?.gravity ?? Gravity.STANDARD;
  if (!(gravity >= 0 && gravity <= Number.MAX_VALUE))
    return fail("gravity", "Gravity must be a nonnegative acceleration.", "range");
  const plane: Frame | undefined = flight.props.land && target(flight.props.land);
  if (flight.props.land && !plane) return fail("land", "Cannot resolve the landing frame.", "reference");
  if (plane && (plane.rotation.x || plane.rotation.z))
    return fail("land", "A tilted landing requires a surface intersection.");
  const launch = air?.launch;
  const course = launch && "type" in launch && launch.type === "course" ? launch : undefined;
  const start: Frame | undefined = course?.start && course.start !== "support" ? target(course.start) : entry;
  const point: Frame | undefined = air?.point ? target(air.point) : start;
  if (!start || !point) return fail("point", "Cannot resolve the flying point.", "reference");
  const datum: Vector = air?.landing === "feet" || bodyLanding ? entry.position : point.position;
  const planeY: number = plane?.position.y ?? (fall ? 0 : datum.y);
  let arrivalRotation: Rotation = entry.rotation;
  let arrivalOffset: Vector = zero;
  let height: number = datum.y - planeY;
  if (bodyLanding && input.rig?.geometry && input.rig.resolve && input.rig.skeleton && input.center) {
    const turns = air?.turns;
    const somersaults = turns && typeof turns.somersaults === "number" ? turns.somersaults : 0;
    const twists = turns?.twists ?? 0;
    const axes = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(turns?.axis === "sagittal" ? 90 : 0);
    const somersaultAxis = Q.rotateVector(axes, { x: 1, y: 0, z: 0 });
    const relative = Q.multiply(
      Q.prepareAxisAngle(somersaultAxis)(somersaults * 360),
      Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(twists * 360),
    );
    arrivalRotation = Q.multiply(entry.rotation, relative);
    const neutralJoints = input.rig.skeleton.bones.map(({ bone }) => ({ bone, flexion: 0, abduction: 0, twist: 0 }));
    const bones = input.rig.resolve({ skeleton: input.rig.skeleton.id, root: null, joints: neutralJoints });
    let lowestRelCom = Infinity;
    for (const seg of input.rig.geometry.segments) {
      const bone = bones[Index[seg.bone as Bone]];
      if (!bone) continue;
      const place = Rigid.preparePoint(Rigid.bone(bone));
      for (const shape of seg.shapes) {
        const core = Physics.modelSolidCore(shape);
        for (const p of core.points) {
          const rel = V.subtract(place(p), input.center);
          const y = Q.rotateVector(arrivalRotation, rel).y - core.radius;
          if (y < lowestRelCom) lowestRelCom = y;
        }
      }
    }
    if (!Number.isFinite(lowestRelCom))
      return fail("landing", "The posed exterior at arrival has no solid carrier.", "reference");
    const cEntry = Q.rotateVector(entry.rotation, input.center);
    const cArrival = Q.rotateVector(arrivalRotation, input.center);
    arrivalOffset = V.subtract(cEntry, cArrival);
    height = (datum.y - planeY) + cEntry.y + lowestRelCom;
  }
  const anchors: Record<string, number> = {};
  let seconds: number;
  let velocity: Vector;
  let resistance: IAerialClock["air"];
  let fallen: IAutoMovieProjectileState | undefined;
  let origin: Vector = entry.position;
  let destination: Vector | undefined;
  let pushSeconds: number | undefined;
  let driveSeconds: number | undefined;
  if (course) {
    const end: Frame | undefined = course.end ? target(course.end) : start;
    if (!end) return fail("launch", "Cannot resolve the course endpoint.", "reference");
    const delta: Vector = V.subtract(end.position, start.position);
    if (push && (delta.x || delta.z || course.travel)) {
      pushSeconds = input.pushSeconds;
      if (!(pushSeconds && pushSeconds > 0 && pushSeconds <= Number.MAX_VALUE))
        return fail("time", "Level travel needs the measured push duration.", "timing");
    }
    // The standing course accelerates on extension. The default low point
    // is the stationary point of the counter-movement cubic (u = 2/3).
    // A named low point is bound later, so retain the whole-clock law there.
    if (pushSeconds && push && !course.travel && !push.props.lowest) {
      driveSeconds = pushSeconds * (1 - (push.props.descent ?? 2 / 3));
      if (!(driveSeconds > 0 && driveSeconds < pushSeconds))
        return fail("descent", "The push needs a positive descent and extension.", "range");
    }
    const solution = courseLaunch(input, course, delta, gravity, driveSeconds ?? pushSeconds ?? 0);
    if (!solution) return fail("launch", "Supply one attainable apex or positive duration and its measurements.", "range");
    seconds = solution.seconds;
    velocity = solution.velocity;
    if (!course.travel) destination = V.add(entry.position, delta);
    if (pushSeconds) origin = V.addScaled(origin, { ...velocity, y: 0 },
      course.travel ? pushSeconds : (driveSeconds ?? pushSeconds) / 2);
  } else {
    if (fall) velocity = fall.velocity ?? zero;
    else if (launch && !("type" in launch)) velocity = launch;
    else if (launch && "type" in launch && launch.type === "carried" && !launch.by && !launch.push && input.velocity)
      velocity = input.velocity;
    else return fail("launch", "The launch needs a resolved velocity or course.");
    if (!(V.length(velocity) + Math.abs(height) <= Number.MAX_VALUE))
      return fail("launch", "The initial velocity or height is outside the available range.", "range");
    if (push && (velocity.x || velocity.z)) {
      pushSeconds = input.pushSeconds;
      if (!(pushSeconds && pushSeconds > 0 && pushSeconds <= Number.MAX_VALUE))
        return fail("time", "Level travel needs the measured push duration.", "timing");
      origin = V.addScaled(origin, { ...velocity, y: 0 }, pushSeconds / 2);
    }
    if (fall && !(height > 0)) return fail("land", "Free fall must start above its support.", "range");
    const area: number = fall?.drag ?? 0;
    if (!(area >= 0 && area <= Number.MAX_VALUE)) return fail("drag", "Invalid drag area.", "range");
    const canopy = fall?.canopy;
    if (area > 0 || canopy) {
      const mass: number | undefined = input.measure?.("mass");
      if (!(mass && mass > 0)) return fail("mass", "Air resistance needs the performer's measured mass.", "reference");
      if (canopy && canopy.height >= height)
        return fail("canopy", "The canopy must open below the exit.", "range");
      resistance = { drop: height, mass, area, ...(canopy && { canopy }) };
      const descent = Air.prepareAirDescent({ ...resistance, velocity });
      if (!descent.success) return fail("drag", "The descent through air could not be integrated.", "range");
      const { open, full } = descent.value;
      seconds = descent.value.seconds;
      fallen = descent.value.at(seconds);
      if (canopy) {
        if (full === undefined) return fail("canopy",
          `The body reaches the ground ${(seconds - open!).toFixed(2)} s after it opens the canopy, which fills in ${canopy.inflation} s.`, "reach");
        anchors.deploy = open!;
        anchors.full = full;
      }
    } else {
      // Jolt 7f019b73 Jolt/Math/FindRoot.h:12-46, UnitTests/Math/MathTests.cpp:86-132.
      // Select the descending crossing, including a return to the launch level.
      const a: number = -gravity / 2;
      const b: number = velocity.y;
      const sign = Binary.binary64SumProductsSign([[b, b], [-4, a, height]]);
      if (sign !== 1) return fail("land", "There is no approaching crossing of the landing level.", "reach");
      const roots: number[] = Roots.quadraticRoots(a, b, height);
      if (a === 0 ? b >= 0 : roots.length !== 2)
        return fail("land", "The descending intersection is unresolved.", "range");
      seconds = Math.max(...roots);
    }
  }
  if (!(seconds > 0 && seconds <= Number.MAX_VALUE))
    return fail("end", "The flight must take a positive representable time.", "timing");
  const final = fallen ? { position: V.add(origin, fallen.position), velocity: fallen.velocity }
    : prepareAerialCourse({ origin, launch: velocity, gravity, seconds })?.(seconds);
  if (!final || !(V.length(final.position) + V.length(final.velocity) <= Number.MAX_VALUE))
    return fail("launch", "The free trajectory exceeds the available range.", "range");
  let rest: IAerialRest | undefined;
  let exit: Frame = { position: V.add(final.position, arrivalOffset), rotation: arrivalRotation };
  if (bodyLanding && bodyGlide) {
    const friction = bodyGlide.friction;
    if (!(friction > 0 && Number.isFinite(friction)))
      return fail("friction", "Ground slide friction must be positive and finite.", "range");
    rest = {
      part: "back", support: { kind: "ground", height: planeY },
      touch: { position: exit.position, velocity: final.velocity },
      law: { type: "slide", deceleration: friction * gravity },
    };
    const slid = prepareAerialRest(rest);
    exit = { position: slid.at(input.settleSeconds ?? slid.stop!).position, rotation: arrivalRotation };
  } else if (bodyLanding && land?.props.give?.type === "cushion") {
    const { feet, on, give } = land.props;
    if (feet !== "back" && feet !== "chest") return fail("feet", "A body that lands on its trunk bears on its back or chest.", "parameter");
    const mat: Frame | undefined = on && station?.(on.subject, on.point);
    if (!on || !mat) return fail("on", "The landing needs the mat's surface.", "reference");
    if (!(Math.abs(mat.position.y - planeY) <= Tolerance.FILM_SITE))
      return fail("on", "The flight must arrive on the mat's surface.", "support");
    const touch = { position: exit.position, velocity: final.velocity };
    rest = { part: feet, support: on, touch, law: { type: "cushion", frequency: give.frequency, gravity } };
    const { deepest, depth } = prepareAerialRest(rest);
    if (deepest > give.travel) return fail("give",
      `The mat gives ${give.travel} m and the body sinks ${deepest.toFixed(3)} m into it.`, "range");
    exit = { position: { ...touch.position, y: touch.position.y - depth }, rotation: arrivalRotation };
  }
  if (destination && !(V.distance(final.position, destination) <= Tolerance.FILM_REFINEMENT))
    return fail("launch", "The flight misses its course endpoint.", "reach");
  if ((plane || fall) && !bodyLanding) {
    const arrival: Vector = V.add(datum, V.subtract(final.position, entry.position));
    const miss: number = plane && air && air.landingPlacement !== "height"
      ? V.distance(arrival, plane.position) : Math.abs(arrival.y - (plane?.position.y ?? 0));
    if (!(miss <= Tolerance.FILM_REFINEMENT)) return fail("land", "The flight misses the landing target.", "reach");
  }
  if (air && velocity.y > 0 && gravity > 0 && velocity.y / gravity <= seconds)
    anchors.apex = velocity.y / gravity;
  if (air?.shape || air?.turns) {
    if (air.closed === undefined) anchors.closed = seconds / 5;
    if (air.open === undefined) anchors.opened = seconds - seconds / 5;
  }
  if (fall || bodyLanding) anchors.touchdown = seconds;
  if (air?.land) anchors.land = seconds;
  if (land && !(final.velocity.y <= 0))
    return fail("time", "The body is still ascending at touchdown.", "timing");
  // Under gravity alone, and under drag straight down, the speed is greatest at
  // an end. Any other descent keeps within the energy that its drop gives.
  const fastest: number = resistance?.canopy || (resistance && (velocity.x || velocity.z))
    ? Math.hypot(V.length(velocity), Math.sqrt(2 * gravity * height))
    : Math.max(V.length(velocity), V.length(final.velocity));
  return { success: true, value: {
    entry, exit, seconds, anchors, origin, launch: velocity, gravity, pushSeconds, driveSeconds,
    air: resistance, fastest, rest, ...(bodyGlide && rest && { slide: { groundY: planeY } }),
    impact: final.velocity, velocity: land || rest ? zero : final.velocity,
  } };
}
