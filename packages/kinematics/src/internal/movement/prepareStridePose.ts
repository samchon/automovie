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
    const root = { ...frame, position: { ...frame.position, y: floor - drop } };
    return { root, targets, drop };
  }
  function pose(t: number): Pose {
    const { root, targets, drop } = support(t);
    const links: Record<string, IAutoMovieQuaternion> = Object.create(null);
    for (const target of targets) if (!target!.apply(drop, links))
      throw new RangeError("No shared body height reaches every contact.");
    return { root, links: { ...links }, travels: {} };
  }
  return { pose, root: (t: number) => support(t).root };
}
