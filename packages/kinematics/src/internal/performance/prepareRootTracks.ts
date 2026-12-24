import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionTrack,
  IAutoMovieQuaternion,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import { enteredCount } from "../human-action/enteredCount";
import type { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import type { prepareLook } from "../human-action/prepareLook";
import { prepareProgramTrack } from "../program/prepareProgramTrack";
import type { IPlacedTrack } from "./IPlacedTrack";
import { prepareLeggedSurfaces } from "./prepareLeggedSurfaces";
import { projectClinicalPose } from "./projectClinicalPose";
import { readPhysicalShape } from "./readPhysicalShape";
import { rigSite, type IRig } from "./retainedRigs";

const zero: Vector = { x: 0, y: 0, z: 0 };
export function prepareRootTracks(
  subject: Reader.ISubject,
  shapes: readonly Shape[],
  tracks: readonly IPlacedTrack[],
  interval: Reader["interval"],
  movements: readonly { body: Moved.IBody; stop: number; action?: string }[] = [],
  rig?: IRig,
  animation?: NonNullable<ReturnType<typeof prepareHumanTracks>["value"]>,
  gazes?: readonly Gaze[],
) {
  const rows = tracks.filter((row) => row.performer === subject.id).map(
    channel,
  );
  const surfaces = subject.surfaces.length && movements.some(({ body }) => body.skin)
    ? prepareLeggedSurfaces(subject)
    : undefined;
  const local = Rigid.prepareRelative(subject.root);
  const solids = shapes.filter((shape) => shape.entryId === subject.id).map(
    (shape) => {
      const physical = readPhysicalShape(shape);
      const anchor = rig?.human && subject.bones && shape.partId
        ? rigSite(rig, subject.bones, shape.partId)
        : undefined;
      const relative = local(shape.frame);
      return {
        shape,
        frame: anchor ? Rigid.prepareRelative(anchor)(relative) : relative,
        carrier: anchor ? shape.partId : null,
        bounds: physical
          ? AutoMovieGeometryPhysics.preparePhysicalShapeBounds(physical)
          : null,
      };
    },
  );
  const frames = subject.frames.map(({ world, ...frame }) => ({
    frame,
    scale: world.scale,
    relative: local({ position: world.translation, rotation: world.rotation }),
  }));
  const hasSolidCarrier = solids.some((s) => s.carrier !== null);
  let boundaryTimes: Set<number> | undefined;
  if (animation?.groupMotion?.times.length) {
    boundaryTimes = new Set(animation.groupMotion.times);
  }
  if (rows.length) {
    boundaryTimes ??= new Set();
    for (let i = 0; i < rows.length; ++i) {
      const r = rows[i]!;
      boundaryTimes.add(r.start);
      boundaryTimes.add(r.stop);
    }
  }
  if (movements.length) {
    boundaryTimes ??= new Set();
    for (let i = 0; i < movements.length; ++i) {
      const r = movements[i]!;
      boundaryTimes.add(r.body.start);
      boundaryTimes.add(r.stop);
    }
  }
  function movement(time: number, left: boolean) {
    for (let i = movements.length - 1; i >= 0; i--) {
      const row = movements[i]!;
      if (row.body.start < time || (row.body.start === time &&
        !left))
        return row;
    }
    return undefined;
  }
  function pose(
    time: number,
    left: boolean,
    overlays = gazes,
    projection?: IRig["resolve"] | null,
  ) {
    let position: Vector = subject.root.position;
    let rotation: IAutoMovieQuaternion = subject.root.rotation;
    let velocity: Vector = zero;
    let angularVelocity: Vector = zero;
    const travel: Reader.ITravel[] = subject.travel.length
      ? subject.travel.map((channel) => ({ ...channel, rate: 0 }))
      : [];
    const entity = movement(time, left);
    if (entity) {
      const { body, stop } = entity;
      const t = Math.min(time, stop);
      const state = body.pose(t);
      position = state.root.position;
      rotation = state.root.rotation;
      const sample = body.rate(t);
      if (sample && (time < stop || (left && time === stop))) {
        velocity = sample.velocity;
        angularVelocity = sample.angularVelocity;
      }
      for (const { bone, joint } of body.entity?.rig.bones ?? []) {
        const value = state.travels[bone];
        if (value === undefined) continue;
        travel.push({
          joint: bone,
          channel: bone,
          value,
          rate: null,
          unit: joint.type === "prismatic" ? "m" : "deg",
          driven: "coupling" in joint && !!joint.coupling,
        });
      }
    }
    for (let i = 0; i < rows.length; ++i) {
      const row = rows[i]!;
      if (entity && row.start < entity.body.start) continue;
      if (row.start > time || (row.start === time && left)) break;
      const { track } = row;
      const t = Math.min(time, row.stop);
      const rate = time < row.stop || (left && time === row.stop)
        ? row.rate(t)
        : 0;
      if (track.type === "transform") {
        const frame = track.at(t);
        position = frame.position;
        rotation = frame.rotation;
        velocity = V.scale(row.delta, rate);
        angularVelocity = V.scale(row.angle, rate);
      } else if (track.type === "position") {
        position = track.at(t);
        velocity = V.scale(row.delta, rate);
      } else if (track.type === "rotation") {
        rotation = track.at(t);
        angularVelocity = V.scale(row.angle, rate);
      } else if (
        track.type === "scalar" &&
        (track.channel.unit === "metres" ||
        track.channel.unit === "degrees")
      ) {
        const name = track.channel.name;
        let index = -1;
        for (let j = 0; j < travel.length; ++j) {
          if (travel[j]!.joint === name) {
            index = j;
            break;
          }
        }
        travel[index < 0 ? travel.length : index] = {
          joint: name, channel: name,
          unit: track.channel.unit === "metres" ? "m" : "deg",
          value: track.at(t), rate: row.scalarDelta * rate, driven: false,
        };
      }
    }
    const active = overlays?.[enteredCount(overlays, (track) => track.start, time, left) -
      1];
    const gaze = active && (time < active.end || (left && time === active.end))
      ? active
      : undefined;
    const keys = animation && (animation.animated || gaze)
      ? animation.at(time, left, gaze, projection)
      : undefined;
    if (keys?.route) {
      position = keys.route.root.position;
      rotation = keys.route.root.rotation;
      velocity = keys.route.velocity ?? zero;
      angularVelocity = keys.route.angularVelocity;
    } else if (keys?.pose?.frame) {
      position = keys.pose.frame.position;
      rotation = keys.pose.frame.rotation;
      velocity = keys.pose.velocity!;
      angularVelocity = keys.pose.angularVelocity!;
    }
    return {
      root: { position, rotation },
      velocity,
      angularVelocity,
      travel,
      unknownVelocity: keys?.route?.velocity === null,
      errors: keys?.errors ?? [],
      limbs: keys?.limbs ?? subject.limbs,
      motion: keys?.motion ?? subject.motion,
      bones: keys?.bones ?? subject.bones,
    };
  }
  function sample({ filmSecond, side }: Reader.IInstant, offset?: Vector, apply?: ApplyGoals,
    demand: "subject" | "full" = "full"): { subject: Reader.ISubject; shapes: Shape[]; errors?: IAutoMovieCompilerFinding[] } {
    const { errors, unknownVelocity, ...state } = pose(
      filmSecond,
      side === "left",
    );
    const entity = movement(filmSecond, side === "left");
    const other = !side && filmSecond > interval.start && filmSecond < interval.end &&
      boundaryTimes?.has(filmSecond) ? pose(filmSecond, true) : null;
    const discontinuous = other && (!V.equals(other.root.position, state.root.position) ||
      Q.angle(other.root.rotation, state.root.rotation) !== 0);
    if (offset)
      state.root =
        { ...state.root, position: V.add(state.root.position, offset) };
    let carried: Reader.ISubject | undefined;
    if (apply) {
      const fitted = apply({ filmSecond, side }, { ...subject, ...state });
      if (!fitted.success) errors.push(...fitted.errors);
      if (fitted.value.root !== state.root) {
        carried = fitted.value;
        state.root = carried.root;
      }
      state.motion = fitted.value.motion;
      state.bones = fitted.value.bones;
      state.limbs = fitted.value.limbs;
    }
    const wantShapes = demand !== "subject" && solids.length > 0;
    const world = frames.length || wantShapes
      ? Rigid.prepareCompose(state.root)
      : undefined;
    let posedFrames: Reader.IFrame[];
    if (frames.length) {
      posedFrames = new Array<Reader.IFrame>(frames.length);
      for (let i = 0; i < frames.length; ++i) {
        const { frame, relative, scale } = frames[i]!;
        const link = frame.type === "part"
          ? null
          : entity?.body.frame(
              frame.type === "joint" ? "link" : "site",
              frame.path[0]!,
              Math.min(filmSecond, entity.stop),
            );
        const bone = rig && state.bones && (frame.type === "joint" || frame.type === "site" ||
          (rig.human && frame.type === "display-site"))
          ? rigSite(rig, state.bones, frame.path[0], state.motion?.pose.compression) : undefined;
        const posed: Frame = link ?? world!(bone ?? relative);
        posedFrames[i] =
          { ...frame, world: Transform.of(posed.position, posed.rotation, scale) };
      }
    } else {
      posedFrames = [];
    }
    const clinical = subject.clinical && state.motion && state.motion !== subject.motion
      ? {
          ...subject.clinical,
          pose: projectClinicalPose(
            subject.clinical.pose,
            state.motion.pose.joints,
          ),
        }
      : subject.clinical;
    const value: Reader.ISubject = {
      ...subject,
      ...state,
      clinical,
      surfaces: surfaces && entity?.body.skin
        ? surfaces(entity.body.skin(Math.min(filmSecond, entity.stop)))
        : subject.surfaces,
      velocity: carried
        ? carried.velocity
        : unknownVelocity || discontinuous || (other && !V.equals(other.velocity, state.velocity))
          ? null
          : state.velocity,
      angularVelocity: carried
        ? carried.angularVelocity
        : discontinuous || (other && !V.equals(other.angularVelocity, state.angularVelocity))
          ? null
          : state.angularVelocity,
      frames: posedFrames,
    };
    let posedShapes: Shape[] = [];
    if (wantShapes) {
      const anchors = hasSolidCarrier && rig && state.bones
        ? new Map<string, Frame | undefined>()
        : undefined;
      posedShapes = new Array<Shape>(solids.length);
      for (let i = 0; i < solids.length; ++i) {
        const { shape, frame, bounds, carrier } = solids[i]!;
        let anchor: Frame | undefined;
        if (carrier && anchors) {
          if (anchors.has(carrier)) anchor = anchors.get(carrier);
          else {
            anchor = rigSite(rig!, state.bones!, carrier);
            anchors.set(carrier, anchor);
          }
        }
        const posed = world!(
          anchor ? Rigid.prepareCompose(anchor)(frame) : frame,
        );
        posedShapes[i] =
          { ...shape, frame: posed, bounds: bounds ? bounds(posed) : shape.bounds };
      }
    }
    return { subject: value, errors, shapes: posedShapes };
  }
  const groupMotion = gazes || rows.length || movements.length || animation?.groupMotion === null ? null : (animation?.groupMotion ??
    { times: [], speed: 0, spin: 0, joints: new Map<AutoMovieHumanoidBone, number>() });
  const articulated = !gazes && !rows.length && !movements.length
    ? animation?.articulated
    : undefined;
  return {
    id: subject.id,
    sample,
    rows,
    pose,
    movements,
    groupMotion,
    articulated,
    animated: !!gazes || !!animation?.animated,
    footSpeed: rows.length || movements.length
      ? undefined
      : animation?.footSpeed,
    contacts: animation?.contacts ?? [],
    footfalls: animation?.footfalls ?? [],
  };
}

type Gaze = NonNullable<ReturnType<typeof prepareLook>["value"]>;

function spin(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): Vector {
  const q = Q.multiply(b, Q.inverse(a));
  const length = Math.hypot(q.x, q.y, q.z);
  if (!length) return zero;
  const turn = 2 * Math.atan2(length, Math.abs(q.w));
  return V.scale(q, (q.w < 0 ? -turn : turn) / length);
}

function channel(item: IPlacedTrack) {
  const { command, start, end } = item;
  const track: IAutoMovieMotionTrack = prepareProgramTrack(
    command,
    start,
    end,
  )!;
  const delta = track.type === "position"
    ? V.subtract(track.at(end), track.at(start))
    : track.type === "transform"
      ? V.subtract(track.at(end).position, track.at(start).position)
      : zero;
  const angle = track.type === "rotation"
    ? spin(track.at(start), track.at(end))
    : track.type === "transform"
      ? spin(track.at(start).rotation, track.at(end).rotation)
      : zero;
  const jerk = command.type === "curve" && command.shape === "minimumJerk"
    ? AutoMovieGeometryMotionSampling.prepareMinimumJerk()
    : null;
  const duration = end - start;
  const rate = (time: number): number => duration === 0 || command.type === "hold"
    ? 0
    : (jerk ? jerk.rate((time - start) / duration) : 1) / duration;
  // The symmetric quintic velocity 30 u² (1-u)² peaks at u = 1/2.
  const peak = duration === 0 || command.type === "hold"
    ? 0
    : (jerk ? jerk.rate(0.5) : 1) / duration;
  const scalarDelta = track.type === "scalar"
    ? track.at(track.end) - track.at(track.start)
    : 0;
  return {
    ...item,
    track,
    delta,
    angle,
    rate,
    speed: V.length(delta) * peak,
    spin: V.length(angle) * peak,
    scalarDelta,
  };
}
