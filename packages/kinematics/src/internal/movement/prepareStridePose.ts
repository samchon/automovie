import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionPose as Pose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { prepareLeggedAttention } from "./prepareLeggedAttention";
import { prepareStrideFigures } from "./prepareStrideFigures";
import { prepareStrideLimb } from "./prepareStrideLimb";
import { prepareStrideLoad } from "./prepareStrideLoad";
import { sampleRoute } from "./sampleRoute";

export function prepareStridePose(
  source: Extract<IEntityClock["source"], { type: "legged" }>,
  clock: IStrideClock,
  rig: IAutoMovieEntity.IPrepared,
  withers: number,
  dimensions: NonNullable<IEntityClock.IInputs["dimensions"]>,
  readPerformance?: Parameters<typeof prepareLeggedAttention>[5],
) {
  if (!(withers > 0 && withers <= Number.MAX_VALUE) || source.ground?.type !== "plane" ||
      !Number.isFinite(source.ground.height) || clock.gait.elevation || clock.gait.bob ||
      (source.neck && clock.gait.nod.range)) return null;
  const floor: number = source.ground.height;
  const rest = rig.pose({ root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, links: {}, travels: {} });
  const figures = source.figures?.length ? prepareStrideFigures(source, clock, rig, withers, rest) : undefined;
  const load = source.pull || source.lameness
    ? prepareStrideLoad(source, clock, rig, rest, withers, dimensions) : undefined;
  if (figures === null || load === null) return null;
  const limbs: NonNullable<ReturnType<typeof prepareStrideLimb>>[] = [];
  const writers = new Set<string>();
  if (clock.contacts && (source.lameness || source.breath?.coupled || clock.strides.some((stride) => {
    const gait = source.table.gaits[stride.gait]!;
    return gait.elevation || gait.bob || (source.neck && gait.nod.range);
  }))) return null;
  const steady = !clock.contacts && clock.route.legs.every(({ curvature, profile }) =>
    !curvature && profile.type === "profile" && !profile.ramp && !profile.brake);
  if (!steady && source.figures?.length) return null;
  const speed = steady ? sampleRoute(clock.route, clock.start).speed : undefined;
  for (const [i, limb] of source.table.limbs.entries()) {
    const effector = rig.entity.effectors.find((row) => row.id === limb.effector);
    if (!effector || effector.chain.some((id) => writers.has(id))) return null;
    for (const id of effector.chain) writers.add(id);
    const changes = clock.contacts?.[i]?.map((contact, n) => {
      const stride = clock.strides[Math.max(0, Math.min(n - 1, clock.strides.length - 1))]!;
      const gait = source.table.gaits[stride.gait]!;
      return { ...contact, height: gait.lift[limb.pair]! * withers, fold: gait.fold[limb.pair]! };
    });
    if (changes?.some((row, j) => !(row.height >= 0 && row.fold >= 0 && Number.isFinite(row.height + row.fold))
      || (j && changes[j - 1]!.start + changes[j - 1]!.duration >= row.start))) return null;
    const read = prepareStrideLimb(rig, rest, effector, clock, clock.strides[0]!.footfalls[i]!,
      speed, clock.gait.lift[limb.pair]! * withers, clock.gait.fold[limb.pair]!, source.table.follow[limb.pair]!,
      figures?.foot, changes);
    if (!read) return null;
    limbs.push(read);
  }
  const parents = new Map(rig.entity.rig.bones.map(bone => [bone.bone, bone.parent]));
  for (const link of writers) {
    const parent = parents.get(link);
    if (parent) writers.add(parent);
  }
  const attention = prepareLeggedAttention(rig, source.attention ?? [],
    clock.companion?.start ?? clock.start, clock.end, writers, readPerformance);
  function support(t: number): Pose {
    const frame = sampleRoute(clock.route, t).frame;
    frame.position.y = floor;
    const base: Pose = { root: frame, links: {}, travels: {} };
    const body = load ? load(t, base) : base;
    // Contact points stay in the course frame. Express them and the floor
    // normal in the loaded trunk frame before intersecting reach spheres.
    const changed = body.root !== frame;
    const toBody = changed ? Rigid.preparePoint(Rigid.prepareRelative(body.root)(frame)) : undefined;
    const up = changed ? Rigid.prepareLocalDirection(body.root)({ x: 0, y: 1, z: 0 }) : undefined;
    const local = steady ? undefined : Rigid.prepareLocalPoint(frame);
    const targets = limbs.map((read) => read(t, toBody, up, local));
    let drop: number = 0;
    for (const target of targets) {
      if (!target) throw new RangeError("A stance lies beyond the limb reach.");
      drop = Math.max(drop, target.sink);
    }
    const links: Record<string, IAutoMovieQuaternion> = Object.assign(Object.create(null), body.links);
    // The unconstrained reach sphere is only an outer bound. Take the
    // largest clinical correction at each shared height, then refit every
    // foot at that same height. Never publish a partially fitted step.
    for (let i = 0; i < 1 - Math.log2(Number.EPSILON); ++i) {
      let correction = 0;
      for (const target of targets) correction = Math.max(correction, target!.apply(drop, links));
      if (correction === 0) {
        const position = body.root.position;
        const root = { ...body.root, position: { ...position, y: position.y - drop } };
        const fitted = { root, links: { ...links }, travels: body.travels };
        return figures ? figures.pose(t, fitted) : fitted;
      }
      if (drop + correction === drop) break;
      drop += correction;
    }
    throw new RangeError("No shared body height reaches every contact at " + t + " s.");
  }
  // Root, joint and hitch reads at one film second share the expensive
  // constrained fit. Keep every published value detached from that fit.
  let previous: { time: number; fitted: Pose } | undefined;
  function sample(t: number): Pose {
    if (previous?.time !== t) previous = { time: t, fitted: support(t) };
    return previous.fitted;
  }
  function root(t: number) {
    const { position, rotation } = sample(t).root;
    return { position: { ...position }, rotation: { ...rotation } };
  }
  function pose(t: number): Pose {
    const fitted = sample(t);
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    for (const id of Object.keys(fitted.links)) links[id] = { ...fitted.links[id]! };
    const frame = root(t);
    for (const window of attention) window.apply(t, frame, links);
    return { root: frame, links: { ...links }, travels: { ...fitted.travels } };
  }
  return { pose, root, peaks: attention.map(window => window.peak) };
}
