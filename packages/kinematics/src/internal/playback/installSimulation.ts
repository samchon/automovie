import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysicalMassPropertiesOperations as Mass,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerModel as Model,
  IAutoMovieCompilerInspection as Inspection,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSimulationInput as Input,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import { AutoMoviePhysicsSimulation } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { readPhysicalShape } from "../performance/readPhysicalShape";
import { projectPolygon, rigsOf, rigSite, type IRig } from "../performance/retainedRigs";
import { encodePhysicalArchive, preparePhysicalPlayback } from "./physicalArchive";
import { solvedWindow } from "./publishSimulation";

interface IBindings {
  simulate: Motion["simulate"];
  simulation: Inspection["simulation"];
}

/** Store simulation results independently of each caller's publication allowance. */
export function installSimulation(registry: Registry): (request: IAutoMovieCompilerRequest) => IBindings {
  const solve = registry.register<Input.IInput, {
    identity: string; result: ReturnType<typeof AutoMoviePhysicsSimulation.solve>;
  }, string, "content">({
    name: "motion.simulation", keying: "content",
    execute: (context, { input }) => ({ success: true, value: {
      identity: context.digest(input), result: context.service("physics.integrate", AutoMoviePhysicsSimulation.solve, input),
    } }),
  });
  return (request) => {
    const read = (input: Input.IInput) => {
      const measured = request.run({}, (context) => solve(context, { type: "content", input }));
      if (!measured.success) return measured;
      const { result, identity } = measured.value;
      if (!result.success) return { success: false as const, value: structuredClone(result.value),
        errors: result.errors.map((error) => ({ ...error, sources: [], iterations: [], segments: [error.path] })) };
      return { success: true as const, history: result.value, identity };
    };
    return {
      simulate(input, maximumBytes) {
        const measured = read(input);
        if (!measured.success) return measured;
        const { history, identity } = measured;
        const archive = encodePhysicalArchive(history, identity, maximumBytes, history);
        if (archive.success) return archive;
        return { success: false, value: { rate: history.rate, end: history.end, frames: structuredClone(history.frames) },
          errors: archive.errors.map((error) => ({ ...error, sources: [], iterations: [], segments: [] })) };
      },
      simulation(input) {
        const measured = read(input);
        if (!measured.success) return measured;
        const { history, identity } = measured;
        const { input: effective, steps, recomputedSteps, tracking } = history;
        return { success: true, value: {
          ...structuredClone({ input: effective, steps, recomputedSteps, tracking }),
          playback: preparePhysicalPlayback(history, identity),
        } };
      },
    };
  };
}

type Window = Exclude<IAutoMovieMotionPerformance.ISimulationWindow, { kind: "kinematic" }>;

function profileFor(
  request: IAutoMovieCompilerRequest, snapshot: IPerformanceSnapshot, id: string,
  policy: Window["subjects"][string], rig?: IRig,
): IAutoMovieResult<IAutoMoviePhysicalProfile, Finding, null> {
  const source = snapshot.performers.find((row) => row.id === id)?.source;
  const missing = () => motionFailure("motion.simulate", "service", id,
    "an articulated profile or rigid model with measured contact materials",
    "A simulated body needs a mass tensor, solids and their material response.");
  if (rig?.profile) return policy.materials ? missing() : { success: true, value: rig.profile };
  if (source?.type !== "spawn" || !policy.materials?.length) return missing();
  const { subject } = source;
  const model: Model.ISource = subject.type === "reference"
    ? { target: subject.target, id: subject.id, scope: subject.scope }
    : { target: subject.type, id: subject.id, scope: [...(snapshot.selection.scope ?? []),
      { type: "performance", id: snapshot.selection.id }, { type: "performer", id }] };
  const properties = request.model.product(model, { type: "properties" });
  if (!properties.success) return properties;
  if (!properties.value) return missing();
  const fixed = request.model.product(model, { type: "fixedParts" });
  if (!fixed.success) return fixed;
  const solids = request.model.product(model, { type: "solids" });
  if (!solids.success) return solids;
  const parts = new Set(fixed.value);
  if (Object.keys(solids.value).some((part) => !parts.has(part))) return missing();
  const { mass, centerOfMass, inertia: { xx, xy, xz, yy, yz, zz } } = properties.value;
  if (!(mass > 0 && Math.min(xx, yy, zz) > 0) || ![mass, xx, xy, xz, yy, yz, zz].every(Number.isFinite))
    return missing();
  const tensor = Mass.physicalPrincipalAxes([[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]]);
  const neutral = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  return { success: true, value: {
    id, mass, centerOfMass, joints: [], materials: [...policy.materials],
    provenance: "Compiled fixed model solids and mass properties with declared contact responses.",
    segments: [{ bone: "root", neutral, mass, centerOfMass, inertia: tensor.moments,
      inertiaRotation: tensor.rotation, shapes: Object.values(solids.value).flat() }],
  } };
}

function bindWindow(
  request: IAutoMovieCompilerRequest, snapshot: IPerformanceSnapshot, reader: Reader,
  window: Window, index: number,
): IAutoMovieResult<Inspection.ISimulation, Finding, null> {
  const { start, end, world, subjects, released = [] } = window;
  const rate = 1 / window.step;
  const count = Math.round((end - start) * rate);
  const duration = count / rate;
  const path = ["simulations", index];
  function refuse(kind: string, reason: string, filmTime = start, subject?: string) {
    const result = motionFailure("motion.simulate", kind, index, "an admitted physical window", reason, path);
    return { ...result, errors: result.errors.map((error) => ({ ...error, location: { filmTime, subject } })) };
  }
  if (!world?.floorBounds || !world.gravity)
    return refuse("parameter", "Declare gravity and a finite floor domain.");
  if (!(start >= reader.interval.start && end <= reader.interval.end && duration > 0 &&
        Number.isSafeInteger(rate) && rate > 0 && Number.isSafeInteger(count) && start + duration === end &&
        count > 0 && count < 2 ** 32 - 1 && count <= world.maximumSteps))
    return refuse("timing", "The archive rate and number of covered steps must be positive integers within budget.");
  if (end !== reader.interval.end)
    return refuse("service", "Continuing after a physical exit requires a verified continuation state.", end);
  if (!Object.keys(subjects).length || new Set(released).size !== released.length ||
      released.some((id) => !Object.hasOwn(subjects, id) || subjects[id]!.releaseOnContact))
    return refuse("reference", "Release each participating subject at most once.");
  const rigs = rigsOf(reader);
  const bodies: Input.IBody[] = [];
  const impulses: Input.IInputImpulse[] = [];
  const forces: Input.IInputForce[] = [];
  let segments = 0;
  for (const [id, policy] of Object.entries(subjects)) {
    const profile = profileFor(request, snapshot, id, policy, rigs?.get(id));
    if (!profile.success) return profile;
    segments += profile.value.segments.length;
    if (!(segments <= world.maximumSegments)) return refuse("budget", "The body exceeds the segment budget.", start, id);
    const { rootStiffness, rootDamping, maximumRootForce, rootTorque, complianceDuration,
      complianceStrength, releaseOnContact } = policy;
    bodies.push({ id, profile: profile.value, targets: [], rootStiffness, rootDamping, maximumRootForce,
      rootTorque, complianceDuration, complianceStrength,
      mode: window.kind === "simulated" ? { kind: "simulated" } : {
        kind: "exaggerated", gravity: window.gravity, compliance: window.compliance,
        impulse: window.impulse, reason: window.reason,
      },
      releaseOnContact: releaseOnContact && {
        start: releaseOnContact.start, end: releaseOnContact.end, otherBody: releaseOnContact.otherBody,
        shapes: [...releaseOnContact.shapes], otherShapes: [...releaseOnContact.otherShapes],
      },
    });
  }
  for (const event of snapshot.forces) {
    const id = event.subject;
    if (!Object.hasOwn(subjects, id)) continue;
    const time = event.kind === "impulse" ? event.time : event.start;
    if (time < start || time >= end) continue;
    const at = event.at;
    const site = typeof at === "string" || at.type === "region"
      ? rigs?.get(id)?.sites.get(typeof at === "string" ? at : at.region)
      : { bone: at.bone, frame: { position: at.point } };
    if (!site) return refuse("reference", "The force has no resolved bone point.", time, id);
    const first = Math.round((time - start) * rate);
    if (start + first / rate !== time) return refuse("timing", "The force starts between cache steps.", time, id);
    const target = { body: id, bone: site.bone, point: site.frame.position };
    if (event.kind === "impulse")
      impulses.push({ ...target, pointFrame: "bone", impulse: event.impulse, step: first + 1 });
    else {
      const last = Math.round((event.end - start) * rate);
      if (event.force.type !== "constant")
        return refuse("service", "An action force needs its resolved world force track.", time, id);
      if (last <= first || last > count || (last === count ? end : start + last / rate) !== event.end)
        return refuse("timing", "The force must span complete cache intervals.", event.end, id);
      forces.push({ ...target, start: first / rate, end: last / rate, force: event.force.value });
    }
  }
  for (let k = 0; k <= count; ++k) {
    const filmSecond = k === count ? end : start + k / rate;
    const sample = reader.read({ filmSecond });
    if (!sample.success) return sample;
    for (const body of bodies) {
      const { id, profile } = body;
      const subject = sample.value.performers.find((row) => row.id === id);
      if (!subject) return refuse("reference", "The participant has no pose.", filmSecond, id);
      if (!k && (!subject.velocity || !subject.angularVelocity || V.length(subject.velocity) ||
          V.length(subject.angularVelocity)))
        return refuse("service", "Moving entry needs initial segment velocities.", filmSecond, id);
      const policy = subjects[id]!;
      const free = released.includes(id);
      const poses: Input.ITarget["segments"] = Object.create(null);
      const worldPose = Rigid.prepareCompose(subject.root);
      const rig = rigs?.get(id);
      for (const { bone } of profile.segments) {
        const local = rig && subject.bones ? rigSite(rig, subject.bones, bone) : undefined;
        if (local) poses[bone] = worldPose(local);
        else if (bone === "root" && !rig?.profile) poses[bone] = subject.root;
        else return refuse("reference", "A physical segment has no posed bone.", filmSecond, id);
      }
      body.targets.push({ segments: poses, strength: free ? 0 : policy.strength,
        jointStrength: free ? undefined : policy.jointStrength,
        supportStrength: free ? undefined : policy.supportStrength,
        releasedJointStrength: policy.releaseOnContact?.releasedJointStrength,
        dynamicSegments: free ? undefined : policy.dynamicSegments,
      });
    }
  }
  const result = request.motion.inspection.simulation({ ...world, duration, rate, bodies, impulses,
    ...(forces.length ? { forces } : {}) });
  if (result.success) return { success: true, value: result.value };
  return { success: false, value: null, errors: result.errors.map((error): Finding => ({
    domain: "compiler", producer: "motion.simulate", kind: error.kind, path: error.path,
    value: error.value, severity: error.severity, reason: error.reason, expected: error.expected, fix: error.fix,
    segments: [...path, ...error.segments], sources: error.sources, iterations: error.iterations,
    location: { ...error.location, filmTime: start + (error.location?.filmTime ?? result.value?.end ?? 0) },
  })) };
}

function projected(
  actor: Reader.ISubject, states: Inspection.IStep["frame"]["bodies"][string], base: string, rig?: IRig,
): Reader.ISubject {
  const state = states[base]!;
  const anchor = rig && actor.bones && rigSite(rig, actor.bones, base);
  const root: Frame = anchor ? Rigid.prepareParent(anchor)(state)
    : { position: state.position, rotation: state.rotation };
  const relative = Rigid.prepareRelative(root);
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  if (rig && actor.bones) for (const [bone, parent] of rig.parents) {
    const original = actor.bones[Index[bone]];
    if (!original) continue;
    const carrier = parent && bones[Index[parent]];
    const previous = parent && actor.bones[Index[parent]];
    const local = carrier && previous ? Rigid.prepareRelative({
      position: previous.worldPosition, rotation: previous.worldRotation,
    })({ position: original.worldPosition, rotation: original.worldRotation }) : undefined;
    const frame = states[bone] ? relative(states[bone]!) : carrier && local ?
      Rigid.prepareCompose({ position: carrier.worldPosition, rotation: carrier.worldRotation })(local) :
      { position: original.worldPosition, rotation: original.worldRotation };
    bones[Index[bone]] = { bone, worldPosition: frame.position, worldRotation: frame.rotation,
      localRotation: carrier ? Q.multiply(Q.inverse(carrier.worldRotation), frame.rotation) : frame.rotation };
  }
  const world = Rigid.prepareCompose(root);
  const fromWorld = Rigid.prepareRelative(actor.root);
  return { ...actor, root, bones: actor.bones ? bones : null,
    velocity: V.add(state.velocity, V.cross(state.angularVelocity, V.subtract(root.position, state.position))),
    angularVelocity: state.angularVelocity, polygon: rig && actor.polygon ? projectPolygon(rig, root, bones) : null,
    frames: actor.frames.map((frame) => {
      const local = rig && (frame.type === "joint" || frame.type === "site") && rigSite(rig, bones, frame.path[0]);
      const pose = world(local || fromWorld({ position: frame.world.translation, rotation: frame.world.rotation }));
      return { ...frame, world: Transform.of(pose.position, pose.rotation, frame.world.scale) };
    }),
  };
}

export function prepareWindows(
  request: IAutoMovieCompilerRequest, snapshot: IPerformanceSnapshot, reader: Reader,
  unavailable: Set<string>,
): IAutoMovieResult<Reader, Finding, Reader | null> {
  if (!snapshot.forces.length && !snapshot.simulations.some((row) => row.kind !== "kinematic"))
    return { success: true, value: reader };
  const errors: Finding[] = [];
  const simulations: Reader.ISimulation[] = [];
  const completed: { start: number; solve: Inspection.ISimulation }[] = [];
  const rigs = rigsOf(reader);
  const roots = new Map<string, string>();
  for (const [i, item] of snapshot.simulations.entries()) {
    if (item.kind === "kinematic") {
      simulations.push({ window: item, duration: item.end - item.start });
      continue;
    }
    const window = structuredClone(item) as Window;
    const ids = Object.keys(window.subjects);
    if (ids.some((id) => roots.has(id))) {
      for (const id of ids) unavailable.add(id);
      errors.push(...motionFailure("motion.simulate", "conflict", i, "independent simulation windows",
        "A performer cannot be integrated by two overlapping worlds.", ["simulations", i]).errors);
      continue;
    }
    const result = bindWindow(request, snapshot, reader, window, i);
    if (!result.success) {
      for (const id of ids) unavailable.add(id);
      errors.push(...result.errors);
      continue;
    }
    for (const { id, profile } of result.value.input.bodies) {
      const children = new Set(profile.joints.map((joint) => joint.child));
      roots.set(id, profile.segments.find((row) => !children.has(row.bone))!.bone);
    }
    const receipt: Reader.ISimulation = { window, duration: result.value.playback.end };
    Object.defineProperty(receipt, solvedWindow, { value: result.value });
    simulations.push(receipt);
    completed.push({ start: window.start, solve: result.value });
  }
  for (const [i, event] of snapshot.forces.entries()) {
    const time = event.kind === "impulse" ? event.time : event.start;
    if (!snapshot.simulations.some((row) => row.kind !== "kinematic" && Object.hasOwn(row.subjects, event.subject)
        && time >= row.start && time < row.end)) {
      unavailable.add(event.subject);
      errors.push(...motionFailure("motion.simulate", "reference", event.subject, "a covering physical window",
        "A force has no simulated recipient at its starting instant.", ["forces", i]).errors);
    }
  }
  const value = preparePerformanceReader({ ...reader, simulations }, reader.interval, (instant) => {
    const result = reader.read(instant);
    if (!result.success) return result;
    const sample = result.value;
    const actors = new Map<string, Reader.ISubject>();
    for (const { start, solve } of completed) {
      if (instant.filmSecond < start || (instant.filmSecond === start && instant.side === "left")) continue;
      const { playback } = solve;
      const time = instant.filmSecond - start;
      const tick = Math.round(time * playback.rate) / playback.rate;
      const states = playback.at(start + tick === instant.filmSecond ? tick : time).bodies;
      for (const actor of sample.performers) if (Object.hasOwn(states, actor.id))
        actors.set(actor.id, projected(actor, states[actor.id]!, roots.get(actor.id)!, rigs?.get(actor.id)));
    }
    if (!actors.size) return result;
    return { success: true, value: { ...sample,
      performers: sample.performers.map((row) => actors.get(row.id) ?? row),
      shapes: sample.shapes.map((shape) => {
        const actor = actors.get(shape.entryId);
        if (!actor) return shape;
        const before = sample.performers.find((row) => row.id === actor.id)!;
        const rig = rigs?.get(actor.id);
        function parent(row: Reader.ISubject): Frame {
          const anchor = rig && shape.partId && row.bones && rigSite(rig, row.bones, shape.partId);
          return anchor ? Rigid.prepareCompose(row.root)(anchor) : row.root;
        }
        const frame = Rigid.prepareCompose(parent(actor))(Rigid.prepareRelative(parent(before))(shape.frame));
        const solid = readPhysicalShape(shape);
        return { ...shape, frame, bounds: solid ? Geometry.preparePhysicalShapeBounds(solid)(frame) : shape.bounds };
      }),
    } };
  }, reader, undefined, "replay");
  return errors.length ? { success: false, errors, value } : { success: true, value };
}
