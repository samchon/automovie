import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionLegged as Legged,
  IAutoMovieMotionPose as Pose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareArc } from "../projectile-flight/prepareArc";

interface IFlight {
  root(time: number): Frame;
  pose(time: number): Pose;
}

// The planted endpoints fix the launch velocity. Drake's free-body arc in
// prepareArc uses film seconds, world metres and gravity along negative Y.
export function prepareLeggedAir(
  keys: readonly Legged.IPoseKey[],
  planted: (time: number) => Pose,
): ReadonlyMap<number, IFlight> | null {
  const flights = new Map<number, IFlight>();
  const euler = Q.prepareFromEuler();
  const jerk = Sampling.prepareMinimumJerk();
  for (const [i, key] of keys.entries()) {
    if (key.planted?.length !== 0) continue;
    const a = keys[i - 1];
    const b = keys[i + 1];
    if (!a || !b || !i || a.planted?.length === 0 || b.planted?.length === 0 ||
        key.shift || key.directions || key.reaches?.length || key.bears ||
        key.pitch !== a.pitch || key.pitch !== b.pitch || key.posture !== a.posture || key.posture !== b.posture)
      return null;
    const start: number = a.time;
    const end: number = b.time;
    const dt: number = end - start;
    const from = planted(start);
    const to = planted(end);
    const origin = from.root.position;
    const gravity = { x: 0, y: -Gravity.STANDARD, z: 0 };
    const velocity = V.addScaled(V.scale(V.subtract(to.root.position, origin), 1 / dt), gravity, -dt / 2);
    const arc = prepareArc({ origin, velocity, gravity, scope: { start, end } });
    if (!arc) return null;
    const rotate = Q.prepareSlerp(from.root.rotation, to.root.rotation);
    const ids = new Set([...Object.keys(from.links), ...Object.keys(to.links), ...Object.keys(key.turns ?? {})]);
    const links = Array.from(ids, (id) => {
      const first = from.links[id] ?? Q.identity();
      const last = to.links[id] ?? Q.identity();
      const turn = key.turns?.[id];
      const middle = turn ? euler({ x: turn[0], y: turn[1], z: turn[2], order: "XYZ" })
        : Q.prepareSlerp(first, last)((key.time - start) / dt);
      return { id, lift: Q.prepareSlerp(first, middle), land: Q.prepareSlerp(middle, last) };
    });
    const root = (t: number): Frame => ({
      position: arc.at(t).position, rotation: rotate((t - start) / dt),
    });
    const flight: IFlight = {
      root,
      pose(t) {
        const rising: boolean = t < key.time;
        const share: number = rising ? (t - start) / (key.time - start) : (t - key.time) / (end - key.time);
        const { s } = jerk.profile(share);
        const values: Record<string, IAutoMovieQuaternion> = Object.create(null);
        for (const link of links) values[link.id] = (rising ? link.lift : link.land)(s);
        return { root: root(t), links: { ...values }, travels: {} };
      },
    };
    flights.set(i - 1, flight);
    flights.set(i, flight);
  }
  return flights;
}
