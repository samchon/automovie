import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionPose as Pose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { prepareStrideLimb } from "./prepareStrideLimb";
import { sampleRoute } from "./sampleRoute";

export function prepareStridePose(
  source: Extract<IEntityClock["source"], { type: "legged" }>,
  clock: IStrideClock,
  rig: IAutoMovieEntity.IPrepared,
  withers: number,
) {
  if (!(withers > 0 && withers <= Number.MAX_VALUE) || source.ground?.type !== "plane" ||
      !Number.isFinite(source.ground.height) || clock.gait.elevation || clock.gait.bob ||
      (source.neck && clock.gait.nod.range) || clock.route.legs.some((leg) => leg.curvature)) return null;
  const floor: number = source.ground.height;
  const rest = rig.pose({ root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, links: {}, travels: {} });
  const limbs: NonNullable<ReturnType<typeof prepareStrideLimb>>[] = [];
  const writers = new Set<string>();
  const speed: number = sampleRoute(clock.route, clock.start).speed;
  for (const [i, limb] of source.table.limbs.entries()) {
    const effector = rig.entity.effectors.find((row) => row.id === limb.effector);
    if (!effector || effector.chain.some((id) => writers.has(id))) return null;
    for (const id of effector.chain) writers.add(id);
    const read = prepareStrideLimb(rig, rest, effector, clock, clock.strides[0]!.footfalls[i]!,
      speed, clock.gait.lift[limb.pair]! * withers, clock.gait.fold[limb.pair]!, source.table.follow[limb.pair]!);
    if (!read) return null;
    limbs.push(read);
  }
  function support(t: number) {
    const targets = limbs.map((read) => read(t));
    let drop: number = 0;
    for (const target of targets) {
      if (!target) throw new RangeError("A stance lies beyond the limb reach.");
      drop = Math.max(drop, target.sink);
    }
    const frame = sampleRoute(clock.route, t).frame;
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    // The unconstrained reach sphere is only an outer bound. Take the
    // largest clinical correction at each shared height, then refit every
    // foot at that same height. Never publish a partially fitted step.
    for (let i = 0; i < 1 - Math.log2(Number.EPSILON); ++i) {
      let correction = 0;
      for (const target of targets) correction = Math.max(correction, target!.apply(drop, links));
      if (correction === 0) {
        const root = { ...frame, position: { ...frame.position, y: floor - drop } };
        return { root, links: { ...links }, travels: {} };
      }
      if (drop + correction === drop) break;
      drop += correction;
    }
    throw new RangeError("No shared body height reaches every contact at " + t + " s.");
  }
  return { pose: (t: number): Pose => support(t), root: (t: number) => support(t).root };
}
