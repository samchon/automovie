import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryKinematicsJointRotation as JointRot,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieArticulatedRig,
  IAutoMovieQuaternion,
  IAutoMovieMotionLegged as Legged,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

import { prepareArc } from "../projectile-flight/prepareArc";

// The planted endpoints fix the launch velocity. Drake's free-body arc in
// prepareArc uses film seconds, world metres and gravity along negative Y.
export function prepareLeggedAir(
  keys: readonly Legged.IPoseKey[],
  planted: (time: number) => Pose,
  bones?: ReadonlyMap<string, IAutoMovieArticulatedRig.IBone>,
): ReadonlyMap<number, IFlight> | null {
  const flights = new Map<number, IFlight>();
  const euler = Q.prepareFromEuler();
  const jerk = Sampling.prepareMinimumJerk();
  function prepareLinkBlend(
    id: string,
    fromRot: IAutoMovieQuaternion,
    toRot: IAutoMovieQuaternion,
  ): (u: number) => IAutoMovieQuaternion {
    const bone = bones?.get(id);
    if (
      bone?.joint.type === "spherical" &&
      bone.joint.limit.type === "clinical"
    ) {
      const { axes, limit, locked } = bone.joint;
      const c = limit.constraint;
      const lockVal = (
        axis: "flexion" | "abduction" | "twist",
      ): number | null => {
        const b = c[axis];
        if (!b || locked?.includes(axis)) return 0;
        if (b.min === b.max) return b.min;
        return null;
      };
      const decompose = JointRot.prepareDecomposeJointRotation(axes);
      const compose = JointRot.prepareJointToQuaternionOnBasis(axes);
      const a = decompose(fromRot);
      const b = decompose(toRot);
      const lockF = lockVal("flexion");
      const lockA = lockVal("abduction");
      const lockT = lockVal("twist");
      return (u: number) =>
        compose({
          flexion: lockF ?? a.flexion + (b.flexion - a.flexion) * u,
          abduction: lockA ?? a.abduction + (b.abduction - a.abduction) * u,
          twist: lockT ?? a.twist + (b.twist - a.twist) * u,
        });
    }
    return Q.prepareSlerp(fromRot, toRot);
  }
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
    const velocity = V.addScaled(
      V.scale(V.subtract(to.root.position, origin), 1 / dt),
      gravity,
      -dt / 2,
    );
    const arc = prepareArc({
      origin,
      velocity,
      gravity,
      scope: { start, end },
    });
    if (!arc) return null;
    const rotate = Q.prepareSlerp(from.root.rotation, to.root.rotation);
    const ids = new Set([
      ...Object.keys(from.links),
      ...Object.keys(to.links),
      ...Object.keys(key.turns ?? {}),
    ]);
    const links = Array.from(ids, (id) => {
      const first = from.links[id] ?? Q.identity();
      const last = to.links[id] ?? Q.identity();
      const turn = key.turns?.[id];
      const middle = turn
        ? euler({ x: turn[0], y: turn[1], z: turn[2], order: "XYZ" })
        : prepareLinkBlend(id, first, last)((key.time - start) / dt);
      return {
        id,
        lift: prepareLinkBlend(id, first, middle),
        land: prepareLinkBlend(id, middle, last),
      };
    });
    const root = (t: number): Frame => ({
      position: arc.at(t).position,
      rotation: rotate((t - start) / dt),
    });
    const flight: IFlight = {
      root,
      pose(t) {
        const rising: boolean = t < key.time;
        const share: number = rising
          ? (t - start) / (key.time - start)
          : (t - key.time) / (end - key.time);
        const { s } = jerk.profile(share);
        const values: Record<string, IAutoMovieQuaternion> = Object.create(null);
        for (const link of links)
          values[link.id] = (rising ? link.lift : link.land)(s);
        return { root: root(t), links: { ...values }, travels: {} };
      },
    };
    flights.set(i - 1, flight);
    flights.set(i, flight);
  }
  return flights;
}

interface IFlight {
  root(time: number): Frame;
  pose(time: number): Pose;
}
