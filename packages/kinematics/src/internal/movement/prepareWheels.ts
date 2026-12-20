import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionPose as Pose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IRoute } from "./IRoute";
import { sampleRoute } from "./sampleRoute";

export function prepareWheels(
  route: IRoute,
  rig: IAutoMovieEntity.IPrepared,
  gear: IEntityClock.IInputs["gear"],
  height: number | undefined,
  independent: ReadonlySet<string>,
) {
  if (!gear || (gear.type !== "ackermann" && gear.type !== "differential") ||
      !(gear.rear >= 0) || !gear.wheels.length || (height !== undefined && !Number.isFinite(height))) return null;
  const steering = gear.type === "ackermann" ? gear : null;
  if (steering && (!(steering.ratio > 0 && steering.lock > 0 && steering.wheelbase > 0 &&
      steering.track >= 0) || steering.suspension || steering.resistance || steering.accelerator || steering.brake))
    return null;
  const joints = new Map(rig.entity.rig.bones.map(({ bone, joint }) => [bone, joint]));
  const owned = new Set(independent);
  const column = steering && joints.get(steering.column);
  if (steering) {
    if (column?.type !== "revolute" || column.coupling || owned.has(steering.column)) return null;
    owned.add(steering.column);
  }
  const neutral: Pose = { root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, links: {}, travels: {} };
  if (gear.wheels.some(({ spin }) => !joints.has(spin))) return null;
  const rest = rig.links!(gear.wheels.map((wheel) => wheel.spin))(neutral);
  const stations: { spin: string; steer?: string; x: number; z: number; radius: number }[] = [];
  for (const { spin, steer, radius, strut } of gear.wheels) {
    const joint = joints.get(spin);
    if (!rest[spin] || !(radius > 0) || joint?.type !== "continuous" || joint.coupling ||
        owned.has(spin) || strut !== undefined) return null;
    owned.add(spin);
    const { x, z } = rest[spin]!.position;
    const yaw = steer === undefined ? undefined : joints.get(steer);
    if (steer !== undefined) {
      if (!steering || yaw?.type !== "revolute" || owned.has(steer)) return null;
      owned.add(steer);
    }
    stations.push({ spin, steer: yaw?.type === "revolute" && yaw.coupling ? undefined : steer, x, z, radius });
  }
  // PhysX f87feb8a physxvehicle/src/steering/VhSteeringFunctions.cpp:42-64.
  // The path radius is measured at the root. Project onto the rear axle
  // before offsetting to each kingpin. Work in units of the path radius
  // so the same expressions admit a straight without division by curvature.
  const offsets: number[] = stations.map(() => 0);
  const rows: { yaw: number; angles: Record<string, number>; rates: number[]; offsets: number[] }[] = [];
  for (const leg of route.legs) {
    if (leg.grade || (leg.profile.type === "cubic" && (steering || gear.rear !== 0 ||
        leg.profile.target.y !== leg.origin.y))) return null;
    const sign: number = leg.reverse ? -1 : 1;
    const k: number = leg.curvature * sign;
    const projection: number = gear.rear * k;
    if (!(Math.abs(projection) <= 1)) return null;
    const rear: number = Math.sqrt((1 - projection) * (1 + projection));
    const yaw: number = -Math.asin(projection);
    if (rows.length && rows[rows.length - 1]!.yaw !== yaw) return null;
    const angles: Record<string, number> = Object.create(null);
    if (steering) {
      const value: number = Math.atan2(k * steering.wheelbase, rear) * R.RAD2DEG * steering.ratio;
      if (!(Math.abs(value) <= steering.lock)) return null;
      angles[steering.column] = value;
    }
    const rates: number[] = [];
    rows.push({ angles, yaw, rates, offsets: [...offsets] });
    for (const [i, wheel] of stations.entries()) {
      const longitudinal: number = rear - k * wheel.x;
      const lateral: number = k * (wheel.z + gear.rear);
      if (wheel.steer !== undefined)
        angles[wheel.steer] = Math.atan2(lateral, longitudinal) * R.RAD2DEG;
      const rate: number = sign * (steering && wheel.steer !== undefined
        ? Math.hypot(longitudinal, lateral) : longitudinal);
      rates.push(rate);
      offsets[i] = offsets[i]! + rate * leg.length;
      if (!Number.isFinite(offsets[i]! / wheel.radius * R.RAD2DEG)) return null;
    }
  }
  // WPILib ad171d1e DifferentialDriveKinematics.hpp:76-92 and
  // DifferentialDriveKinematicsTest.cpp:48-80. Integrate v - x*omega
  // directly over a timed spline. Jolt 7f019b73 WheeledVehicleController.cpp
  // 704-713 supplies the no-slip relation, not a traction certificate.
  function spinAt(sample: IRoute.ISample, i: number): number {
    const wheel = stations[i]!;
    const row = rows[sample.index]!;
    const distance: number = row.offsets[i]! + sample.distance * row.rates[i]! -
      (route.legs[sample.index]!.profile.type === "cubic" ? wheel.x * (sample.yaw - route.legs[0]!.yaw) : 0);
    return distance / wheel.radius * R.RAD2DEG;
  }
  function place(sample: IRoute.ISample): Frame {
    const { frame } = sample;
    const yaw: number = rows[sample.index]!.yaw;
    return {
      position: height === undefined ? frame.position : { ...frame.position, y: height },
      rotation: yaw ? Q.multiply(frame.rotation, R.axisAngle({ x: 0, y: 1, z: 0 }, yaw * R.RAD2DEG)) : frame.rotation,
    };
  }
  function pose(t: number, travels: Record<string, number>): Pose {
    const sample = sampleRoute(route, t);
    Object.assign(travels, rows[sample.index]!.angles);
    for (const [i, wheel] of stations.entries()) travels[wheel.spin] = spinAt(sample, i);
    return { root: place(sample), travels: { ...travels }, links: {} };
  }
  const cycles: IAutoMovieMotionCycle[] = stations.map(({ spin, radius }, i) => {
    function turns(t: number): number {
      return spinAt(sampleRoute(route, t), i) / 360;
    }
    return {
      name: spin, count: (t) => Math.floor(Math.abs(turns(t))),
      phase: (t) => { const angle: number = turns(t); return angle - Math.floor(angle); },
      period: (t) => {
        const sample = sampleRoute(route, t);
        return 2 * Math.PI * radius / Math.abs(sample.speed * rows[sample.index]!.rates[i]!);
      },
      footfalls: () => [],
    };
  });
  return { cycles, pose, root: (t: number): Frame => place(sampleRoute(route, t)) };
}
