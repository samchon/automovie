import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryPolynomialRootsOperations as Roots,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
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
import { aerialHipTurn } from "./aerialHipTurn";
import { aerialMassHistory } from "./aerialMassHistory";
import { aerialReach } from "./aerialReach";
import { arrivalPose } from "./arrivalPose";
import { courseLaunch } from "./courseLaunch";
import { levelHeading } from "./levelHeading";
import { prepareAerialCourse } from "./prepareAerialCourse";
import { prepareAerialRest } from "./prepareAerialRest";

export function prepareAerialClock(
  input: IAerialInput,
): IAutoMovieResult<IAerialClock, Registry.IRelative<string>, null> {
  const { parts, performer, station } = input;
  let { entry } = input;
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
  const lead = air?.landing === "body" || air?.landing === "hands" ? air.landing : undefined;
  const arrival = air?.arrival?.shape;
  let turns: IAerialClock["turns"];
  if (air?.turns || arrival?.pitch) {
    const { somersaults: count, twists = 0, axis } = air?.turns ?? { somersaults: 0 };
    let somersaults: number;
    if (count === "hipFirst") {
      if (lead !== "body" || axis === "sagittal" || arrival?.pitch)
        return fail("turns", "A hip-first turn is a turn backward into a landing on the body, without a pitch of its own.", "conflict");
      const joints = arrival && input.rig ? arrivalPose(arrival, input.joints ?? [], input.rig) : input.joints ?? [];
      const back = joints && input.rig &&
        aerialHipTurn(input.rig, joints, Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(twists * 360));
      if (typeof back !== "number") return fail("turns", "A hip-first turn needs the measured body.", "reference");
      somersaults = -back;
    } else somersaults = count;
    if (arrival?.pitch && axis === "sagittal")
      return fail("arrival", "A pitched arrival cannot end a turn about the sagittal axis.", "conflict");
    // The feet take a part of a turn too: the landing rights the body over them.
    turns = { somersaults: somersaults + (arrival?.pitch ?? 0) / 360, twists, axis };
  }
  const taken = air?.launch && "type" in air.launch && air.launch.type === "carried" ? input.spin : undefined;
  if (taken) {
    if (lead) return fail("landing", "A body that its support left turning meets the surface when its turn does, which needs time and attitude solved together.");
    if (turns) return fail("turns", "The turning speed the body leaves its support with already decides its turn.", "conflict");
    if (!land) return fail("land", "A body that its support left turning needs the landing that rights it.");
    const centre: Vector | undefined = input.rig && aerialMassHistory(input.rig, input.joints ?? [], null, 0)?.(0).centre;
    if (!centre) return fail("launch", "A turning release needs the measured segments of the body.", "reference");
    // The landing rights the body about its mass centre, so an upright body with the same centre times it.
    const rotation: Rotation = levelHeading(entry.rotation);
    entry = { rotation, position: V.add(entry.position,
      V.subtract(Q.rotateVector(entry.rotation, centre), Q.rotateVector(rotation, centre))) };
  }
  const gravity: number = air?.gravity ?? Gravity.STANDARD;
  if (!(gravity >= 0 && gravity <= Number.MAX_VALUE))
    return fail("gravity", "Gravity must be a nonnegative acceleration.", "range");
  const plane: Frame | undefined = flight.props.land && target(flight.props.land);
  if (flight.props.land && !plane) return fail("land", "Cannot resolve the landing frame.", "reference");
  const normal: Vector = plane ? Q.rotateVector(plane.rotation, { x: 0, y: 1, z: 0 }) : { x: 0, y: 1, z: 0 };
  const level: boolean = !plane || (plane.rotation.x === 0 && plane.rotation.z === 0);
  if (normal.y <= 0) return fail("land", "A landing surface must face upward.", "support");
  const launch = air?.launch;
  const course = launch && "type" in launch && launch.type === "course" ? launch : undefined;
  const start: Frame | undefined = course?.start && course.start !== "support" ? target(course.start) : entry;
  const point: Frame | undefined = air?.point ? target(air.point) : start;
  if (!start || !point) return fail("point", "Cannot resolve the flying point.", "reference");
  const datum: Vector = air?.landing === "feet" || lead ? entry.position : point.position;
  const planeY: number = plane?.position.y ?? (fall ? 0 : datum.y);
  const pose = arrival && input.rig && arrivalPose(arrival, input.joints ?? [], input.rig);
  if (arrival && !pose) return fail("arrival", "The arrival shape needs the measured skeleton and its joint angles.", "reference");
  let arrivalRotation: Rotation = entry.rotation;
  let arrivalOffset: Vector = zero;
  // From the course to the point that meets the landing.
  let reach: Vector = zero;
  if (lead) {
    const joints = pose ?? input.joints ?? [];
    const centre: Vector | undefined = pose && input.rig
      ? aerialMassHistory(input.rig, joints, null, 0)?.(0)?.centre : input.center;
    const axes = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(turns?.axis === "sagittal" ? 90 : 0);
    const somersaultAxis = Q.rotateVector(axes, { x: 1, y: 0, z: 0 });
    const relative = Q.multiply(
      Q.prepareAxisAngle(somersaultAxis)((turns?.somersaults ?? 0) * 360),
      Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })((turns?.twists ?? 0) * 360),
    );
    arrivalRotation = Q.multiply(entry.rotation, relative);
    const arm: Vector | null | undefined = centre && input.rig &&
      aerialReach(input.rig, joints, arrivalRotation, centre, lead, normal);
    if (!centre || !arm)
      return fail("landing", "The posed exterior at arrival is needed to time this contact.", "reference");
    const standing = Q.rotateVector(entry.rotation, centre);
    arrivalOffset = V.subtract(standing, Q.rotateVector(arrivalRotation, centre));
    reach = V.add(standing, arm);
  }
  // Metres from the landing surface to the point that meets it, along its normal.
  const height: number = level ? datum.y - planeY + reach.y
    : V.dot(V.subtract(V.add(datum, reach), plane!.position), normal);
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
    // The end is where the leading hands meet it, or the height at which the body does.
    const delta: Vector = V.subtract(V.subtract(end.position, start.position),
      lead === "hands" ? reach : { x: 0, y: reach.y, z: 0 });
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
      if (!level) return fail("land", "A descent through air is timed to level ground.");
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
      // Along the normal the course is a quadratic of time on any plane.
      const a: number = (-gravity / 2) * normal.y;
      const b: number = level ? velocity.y : V.dot(velocity, normal);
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
  if (!level && (bodyGlide || land?.props.give || parts.some((part) => part.type === "immersed")))
    return fail("land", "A slide, a mat and water after a flight need a level surface.");
  let exit: Frame = { position: V.add(final.position, arrivalOffset), rotation: arrivalRotation };
  const water = parts.find((p) => p.type === "immersed");
  if (water?.type === "immersed") {
    const { start: enters, stop, speed, stroke, water: { surface, density, fins } } = water.props;
    const { settleSeconds } = input;
    if (enters !== flight.props.end || land || bodyGlide || !stop || stroke || speed !== undefined)
      return fail("water", "Water after a flight stops the body it receives; begin a stroke in the next action.");
    if (density !== undefined || fins)
      return fail("water", "The stop takes its given time, whatever the density of the water and the blades of the feet.");
    if (!(Math.abs(surface - planeY) <= Tolerance.FILM_SITE))
      return fail("water", "The flight must arrive on the water's surface.", "support");
    if (!(settleSeconds && settleSeconds > 0))
      return fail("water", "The stop under the surface needs its duration.", "timing");
    rest = { touch: { position: exit.position, velocity: final.velocity }, law: { type: "water", seconds: settleSeconds } };
    exit = { position: prepareAerialRest(rest).at(settleSeconds).position, rotation: arrivalRotation };
  } else if (bodyLanding && bodyGlide) {
    const friction = bodyGlide.friction;
    if (!(friction > 0 && Number.isFinite(friction)))
      return fail("friction", "Ground slide friction must be positive and finite.", "range");
    rest = {
      bearing: { part: "back", support: { kind: "ground", height: planeY } },
      touch: { position: exit.position, velocity: final.velocity },
      law: { type: "slide", deceleration: friction * gravity },
    };
    exit = { position: prepareAerialRest(rest).at(input.settleSeconds ?? Infinity).position, rotation: arrivalRotation };
  } else if (bodyLanding && land?.props.give?.type === "cushion") {
    const { feet, on, give } = land.props;
    if (feet !== "back" && feet !== "chest") return fail("feet", "A body that lands on its trunk bears on its back or chest.", "parameter");
    const mat: Frame | undefined = on && station?.(on.subject, on.point);
    if (!on || !mat) return fail("on", "The landing needs the mat's surface.", "reference");
    if (!(Math.abs(mat.position.y - planeY) <= Tolerance.FILM_SITE))
      return fail("on", "The flight must arrive on the mat's surface.", "support");
    const touch = { position: exit.position, velocity: final.velocity };
    rest = { bearing: { part: feet, support: on }, touch, law: { type: "cushion", frequency: give.frequency, gravity } };
    const { deepest, depth } = prepareAerialRest(rest);
    if (deepest > give.travel) return fail("give",
      `The mat gives ${give.travel} m and the body sinks ${deepest.toFixed(3)} m into it.`, "range");
    exit = { position: { ...touch.position, y: touch.position.y - depth }, rotation: arrivalRotation };
  }
  if (destination && !(V.distance(final.position, destination) <= Tolerance.FILM_REFINEMENT))
    return fail("launch", "The flight misses its course endpoint.", "reach");
  if (plane || fall) {
    const met: Vector = V.add(V.add(datum, V.subtract(final.position, entry.position)), reach);
    const miss: number = plane && air && !bodyLanding && air.landingPlacement !== "height"
      ? V.distance(met, plane.position)
      : Math.abs(plane ? V.dot(V.subtract(met, plane.position), normal) : met.y);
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
  if (land && V.dot(final.velocity, normal) > 0)
    return fail("time", "The body still leaves the surface at touchdown.", "timing");
  // Under gravity alone, and under drag straight down, the speed is greatest at
  // an end. Any other descent keeps within the energy that its drop gives.
  const fastest: number = resistance?.canopy || (resistance && (velocity.x || velocity.z))
    ? Math.hypot(V.length(velocity), Math.sqrt(2 * gravity * height))
    : Math.max(V.length(velocity), V.length(final.velocity));
  return { success: true, value: {
    entry: input.entry, spin: taken, exit, seconds, anchors, origin, launch: velocity, gravity, pushSeconds, driveSeconds,
    air: resistance, fastest, rest, turns, land: level ? undefined : plane, ...(bodyGlide && rest && { slide: { groundY: planeY } }),
    impact: final.velocity, velocity: land || rest ? zero : final.velocity,
  } };
}
