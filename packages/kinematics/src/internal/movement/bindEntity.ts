import {
  AutoMovieGeometrySpatialPath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieEntity,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

import { planTrajectory } from "../motion-path/timing/planTrajectory";
import { bindOrbit } from "../orbit/bindOrbit";
import type { IEntityClock } from "./IEntityClock";
import { bindBank } from "./bindBank";
import { bindStates } from "./bindStates";
import { bindWings } from "./bindWings";
import { channelValue } from "./channelValue";
import { leverLaunch } from "./leverLaunch";
import { prepareEntityRig } from "./prepareEntityRig";
import { prepareFlight } from "./prepareFlight";
import { prepareHop } from "./prepareHop";
import { prepareHull } from "./prepareHull";
import { prepareJet } from "./prepareJet";
import { prepareLeggedSkin } from "./prepareLeggedSkin";
import { prepareSailReader } from "./prepareSailReader";
import { prepareSingleTrack } from "./prepareSingleTrack";
import { prepareStandingBody } from "./prepareStandingBody";
import { prepareStridePose } from "./prepareStridePose";
import { prepareWheels } from "./prepareWheels";
import { readLever } from "./readLever";
import { readPeriodicCycle } from "./readPeriodicCycle";
import { routeIndex } from "./routeIndex";
import { sampleMove } from "./sampleMove";
import { sampleRoute } from "./sampleRoute";
import { strideCycle } from "./strideCycle";

const zero = { x: 0, y: 0, z: 0 };
const origin = { position: zero, rotation: { ...zero, w: 1 } };

export function bindEntity(
  clock: IEntityClock,
  model: IAutoMovieEntity | null,
  entry: Frame = origin,
  inputs: IEntityClock.IInputs = {},
  onFailure?: (finding: IAutoMovieCompilerFinding) => void,
): Moved.IBody | null {
  const { start, end, channels, source, instants } = clock;
  const orbit = clock.orbit && bindOrbit(clock.orbit);
  const course = source.type === "entity" ? source.course : undefined;
  const planned = course?.type === "trajectory" && !inputs.trajectory && course.bank !== undefined &&
    course.trajectory.kind === "timed" ? planTrajectory(course.trajectory) : undefined;
  const airborne = course?.type === "trajectory"
    ? (inputs.trajectory ?? planned?.value)
    : undefined;
  const bank = airborne ? bindBank(airborne) : undefined;
  const states = bindStates(clock);
  const entity = model ?? undefined;
  if (
    source.type === "leggedPose" ||
    source.type === "leggedAct" ||
    source.type === "leggedSpans"
  ) {
    if (
      !entity ||
      !clock.posture ||
      source.ground.type !== "plane" ||
      !Number.isFinite(source.ground.height)
    )
      return null;
    return prepareStandingBody(
      entity,
      {
        ...clock.posture,
        table: source.table,
        attention: source.attention,
        breath: source.breath,
        twitches: source.twitches,
      },
      source.ground.height,
      clock.route,
      inputs.dimensions?.withersHeight,
      inputs.readPerformance,
    );
  }
  const driven = new Set(channels.map((row) => row.link));
  const { tip } = clock;
  const hop = course?.type === "hop" ? prepareHop(course) : null;
  if (tip !== undefined) {
    if (!entity || !hop || driven.has(tip)) return null;
    driven.add(tip);
  }
  const wings = clock.wings &&
    bindWings(clock.wings, entity, driven, start, end);
  if (wings === null) return null;
  const boom = clock.sail?.boom;
  if (boom !== undefined) {
    if (!entity || driven.has(boom)) return null;
    driven.add(boom);
  }
  const rig = entity ? prepareEntityRig(entity, driven) : null;
  if ((entity || channels.length) && !rig) return null;
  const signs = new Map<string, number>();
  if (rig && entity) {
    const joints = new Map(
      entity.rig.bones.map(({ bone, joint }) => [bone, joint]),
    );
    if (source.type === "entity") for (const drive of source.travels ?? []) {
      if (drive.type === "band") {
        const joint = joints.get(drive.link);
        if (joint?.type !== "prismatic" || joint.coupling || (end === Infinity &&
            (drive.direction === 1 ? joint.limit.max !== Infinity : joint.limit.min !== -Infinity))) return null;
      } else if (drive.type === "swing") {
        const joint = joints.get(drive.link);
        if (
          (joint?.type !== "revolute" &&
          joint?.type !== "continuous") ||
          joint.coupling
        )
          return null;
      }
    }
    if (tip !== undefined && course?.type === "hop") {
      const joint = joints.get(tip);
      if (joint?.type !== "prismatic" || joint.coupling) return null;
      const placed = rig.prepared.links!([tip])({
        root: origin,
        links: {},
        travels: {},
      })[tip]!;
      const axis = Q.rotateVector(placed.rotation, V.normalize(joint.axis));
      if (!(axis.y > 0 && Math.hypot(axis.x, axis.z) <= 2 * Math.PI * Number.EPSILON &&
          V.distance(placed.position, { ...zero, y: -course.leg }) <= Number.EPSILON * course.leg)) return null;
    }
    if (boom !== undefined) {
      const joint = joints.get(boom);
      if (
        !joint ||
        (joint.type !== "revolute" &&
        joint.type !== "continuous") ||
        joint.coupling
      )
        return null;
      const placed = rig.prepared.links!([boom])({
        root: origin,
        links: {},
        travels: {},
      })[boom]!;
      const axis = Q.rotateVector(placed.rotation, V.normalize(joint.axis));
      if (
        !(axis.y > 0 &&
        Math.hypot(axis.x, axis.z) <= 2 * Math.PI * Number.EPSILON)
      )
        return null;
    }
    for (const { link, axis, roll } of channels) {
      const joint = joints.get(link);
      if (roll && (joints.get(roll.along)?.type !== "prismatic" ||
          (joint?.type !== "continuous" &&
            joint?.type !== "revolute"))) return null;
      if (!axis) continue;
      if (joint?.type !== "continuous" || !(V.length(axis) > 0)) return null;
      const placed = rig.prepared.links!([link])({
        root: origin,
        links: {},
        travels: {},
      })[link]!;
      const direction = Q.rotateVector(
        placed.rotation,
        V.normalize(joint.axis),
      );
      const unit = V.normalize(axis);
      // One full turn of binary64 roundoff, as in Geometry's articulated axes.
      if (!(V.length(V.cross(direction, unit)) <=
        2 * Math.PI * Number.EPSILON))
        return null;
      signs.set(link, Math.sign(V.dot(direction, unit)));
    }
  }
  const surface = source.type === "vehicle" ? source.guide.surface : undefined;
  const height = surface?.type === "plane" ? surface.height : undefined;
  if (source.type === "vehicle" && source.guide.type === "trajectory" && inputs.gear?.type !== "hull" &&
      (source.guide.rowing || surface?.type === "surface")) return null;
  const slips = source.type === "vehicle" && source.guide.type === "trajectory"
    ? source.guide.slips
    : undefined;
  if (slips?.length && inputs.gear?.type !== "ackermann") return null;
  const wheels = source.type === "vehicle" && rig && inputs.gear?.type === "hull" && source.guide.type === "trajectory" && clock.route
    ? prepareHull(clock.route, rig.prepared, inputs.gear, source.guide, driven)
    : source.type === "vehicle" && rig && inputs.gear?.type === "two-wheel" && source.guide.type === "trajectory"
      ? prepareSingleTrack(
          source.guide.trajectory,
          inputs.trajectory,
          rig.prepared,
          inputs.gear,
          height,
          driven,
        )
      : source.type === "vehicle" && rig && clock.route
        ? prepareWheels(
            clock.route,
            rig.prepared,
            inputs.gear,
            height,
            driven,
            slips,
          )
        : null;
  const withers = inputs.dimensions?.withersHeight ??
    (source.type === "legged" && source.table.scaling === "absolute" ? source.table.reference : undefined);
  const strideResult =
    source.type === "legged" && clock.stride && rig && withers !== undefined
      ? prepareStridePose(
          source,
          clock.stride,
          rig.prepared,
          withers,
          inputs.dimensions ?? {},
          inputs.readPerformance,
        )
      : null;
  if (strideResult && !strideResult.success) {
    onFailure?.(strideResult.errors[0]!);
    return null;
  }
  const stride = strideResult?.success ? strideResult.value : null;
  if (
    (source.type === "vehicle" &&
    !wheels) ||
    (source.type === "legged" &&
    !stride)
  )
    return null;
  const sail = clock.sail && prepareSailReader(clock.sail);
  if (clock.sail && !sail) return null;
  const offset: number = inputs.offset ?? 0;
  const path = course?.type === "path"
    ? (inputs.track ?? AutoMovieGeometrySpatialPath.prepare(course.path))
    : null;
  if (course?.type === "path") {
    if (!path || !(offset >= 0 &&
      offset < path.length) || (course.span !== undefined && !(course.span > 0 &&
      (course.path.closed ? course.span < path.length : course.span <= path.length)))) return null;
    const positions = "from" in course.run
      ? [course.run.from, course.run.to]
      : course.run.map((mark) => mark.distance);
    if (
      positions.some((x) => x < (course.path.closed ? 0 : offset + (course.span ?? 0)) || x > path.length)
    )
      return null;
    if (clock.trail) for (const { from, to } of clock.trail.values())
      if (course.path.closed ? to - from >= path.length : to > path.length)
        return null;
  }
  function limit(time: number): number {
    return Math.max(start, Math.min(end, time));
  }
  function distance(t: number): number {
    if (clock.path) return sampleMove(clock.path, t).value;
    if (course?.type !== "path" || "from" in course.run) return 0;
    const marks = course.run;
    const i: number = routeIndex(marks, t, (mark) => mark.time);
    const a = marks[i]!;
    const b = marks[i + 1];
    if (!b || t <= a.time) return a.distance;
    const u = (t - a.time) / (b.time - a.time);
    return (1 - u) * a.distance + u * b.distance;
  }
  // AutoMovie 3c0be7ab40 prepareChainAlong.ts. Leading and trailing
  // stations follow the same transported path as a two-bogie carriage.
  function chordFrame(station: number, span: number): Frame {
    if (!path || course?.type !== "path")
      throw new RangeError("A chord needs a path.");
    if (!course.path.closed && station < span)
      throw new RangeError("The segment extends before the path.");
    const wrap = (s: number) => s < 0
      ? s - Math.floor(s / path.length) * path.length
      : s;
    const frame = path.at(wrap(station));
    const tail = path.at(wrap(station - span));
    const chord = V.subtract(frame.position, tail.position);
    const up = { ...zero, y: 1 };
    const normal = Q.rotateVector(frame.rotation, up);
    if (!(V.length(V.cross(chord, normal)) >
      0))
      throw new RangeError("The segment has no heading.");
    frame.rotation =
      Rotation.aimPlane({ ...zero, z: 1 }, up, V.normalize(chord), normal, 0);
    return frame;
  }
  function root(time: number): Frame {
    const t = limit(time);
    if (orbit) return orbit.root(t);
    if (hop) return hop.sample(t).frame.transform;
    if (sail) return sail(t);
    if (states) return states(t).transform;
    if (clock.flight)
      return prepareFlight.frame(clock.flight.phases, t).transform;
    if (clock.jet) return prepareJet.frame(clock.jet, t).transform;
    if (stride) return stride.root(t);
    if (wheels) return wheels.root(t);
    if (bank) return bank.root(t);
    if (inputs.trajectory) {
      const { translation, rotation } = inputs.trajectory.at(t).placement;
      return { position: { ...translation }, rotation: { ...rotation } };
    }
    if (clock.route)
      return sampleRoute(clock.route, t, course?.type === "trajectory").frame;
    if (course?.type === "translation") return {
      position: V.addScaled(course.frame.position, course.velocity, t), rotation: { ...course.frame.rotation },
    };
    if (course?.type === "path" && path) {
      const station: number = distance(t) - offset;
      const d: number = station < 0 ? station + path.length : station;
      const frame = course.span ? chordFrame(d, course.span) : path.at(d);
      return course.mount ? Rigid.prepareCompose(frame)(course.mount) : frame;
    }
    return structuredClone(
      course?.type === "placement" ? course.placement : entry,
    );
  }
  function values(t: number): Record<string, number> {
    const travels: Record<string, number> = Object.create(null);
    wings?.drive(t, travels);
    for (const row of channels) {
      const { link, roll } = row;
      travels[link] = roll ? (t <= roll.start ? 0 : (travels[roll.along]! - roll.initial) * roll.scale)
        : channelValue(row, t) * (signs.get(link) ?? 1);
      if (!Number.isFinite(travels[link]))
        throw new RangeError("Unrepresentable joint travel for " + link);
    }
    return travels;
  }
  // These channels are monotone between consecutive endpoints. Include
  // every endpoint before allowing a reader to expose a joint coordinate.
  if (rig || (course?.type === "path" && course.span !== undefined)) {
    const limits = new Set([start, ...channels.flatMap((channel) =>
      channel.moves.flatMap((move) => [move.start, move.end]).filter(Number.isFinite))]);
    if (hop) limits.add(hop.start + hop.half);
    if (course?.type === "path" && !("from" in course.run))
      for (const mark of course.run) limits.add(mark.time);
    if (Number.isFinite(end)) limits.add(end);
    if (clock.sail?.crossing !== undefined) limits.add(clock.sail.crossing);
    for (const { roll } of channels) if (roll) limits.add(roll.start);
    if (wheels && clock.route)
      for (const leg of clock.route.legs) limits.add(leg.start);
    if (stride) for (const peak of stride.peaks) limits.add(peak);
    if (stride) for (const foot of clock.stride!.strides[0]!.footfalls) {
      const period: number = clock.stride!.period;
      limits.add(start + period * foot.touchdown);
      limits.add(start + period * (foot.touchdown + foot.duty));
      limits.add(start + period * (foot.touchdown + (1 + foot.duty) / 2));
    }
    try {
      for (const t of limits) {
        const sample = pose(t);
        if (rig && !rig.admits(sample)) return null;
      }
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  }
  function pose(time: number): Pose {
    const t: number = limit(time);
    if (stride) return stride.pose(t);
    const travels = values(t);
    if (hop) {
      const sample = hop.sample(t);
      if (tip !== undefined) travels[tip] = sample.compression;
      return {
        root: sample.frame.transform,
        links: {},
        travels: { ...travels },
      };
    }
    if (wheels) return wheels.pose(t, travels);
    if (sail)
      return { root: sail(t, travels), links: {}, travels: { ...travels } };
    return { root: root(time), links: {}, travels: { ...travels } };
  }
  const lever = channels.find((row) =>
    row.moves.some((move) => move.shape.type === "lever"),
  );
  const throwMove = lever?.moves.find((move) => move.shape.type === "lever");
  const launch = lever && throwMove?.shape.type === "lever" ? {
    [leverLaunch]: { link: lever.link, time: throwMove.end,
      radians: readLever(throwMove.shape, throwMove.end - throwMove.start).rate * Q.DEG2RAD },
  } : {};
  return {
    ...launch, start, end, pose, root, entity,
    skin: source.type === "legged" ? prepareLeggedSkin(source, start, end, root, inputs.readPerformance, clock.stride) : undefined,
    cycles: [...(clock.cycles ?? []).map(readPeriodicCycle),...(wheels?.cycles ?? wings?.cycles ?? (clock.stride ? [strideCycle(clock.stride)] : []))],
    instants: instants.map((row) => ({ ...row })),
    frame(type, id, time) {
      const segment = type === "link" && clock.trail?.get(id);
      if (segment)
        return chordFrame(distance(limit(time)) - offset - segment.from, segment.to - segment.from);
      return rig ? rig.frame(pose(time), type, id) : null;
    },
    rate(time) {
      if (hop && time >= start && time <= end) return hop.sample(time).frame;
      if (orbit && time >= clock.orbit!.epoch && time >= start && time <= end)
        return orbit.rate(time);
      if (states && time >= start && time <= end) return states(time);
      if (bank && time >= start && time <= end) return bank.rate(time);
      if (clock.jet && time >= start && time <= end)
        return prepareJet.frame(clock.jet, time);
      if (
        course?.type === "path" || wheels || sail || clock.route || inputs.trajectory
      )
        return null;
      if (
        clock.flight && time >= start && time <= end && time >= clock.flight.start && time <= clock.flight.end
      )
        return prepareFlight.frame(clock.flight.phases, time);
      const velocity = course?.type === "translation" && time >= start && time <= end ? course.velocity : zero;
      return { transform: root(time), velocity: { ...velocity }, angularVelocity: { ...zero }, acceleration: { ...zero } };
    },
  };
}
