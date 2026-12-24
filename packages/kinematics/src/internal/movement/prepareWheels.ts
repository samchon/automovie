import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IRoute } from "./IRoute";
import { prepareSlides } from "./prepareSlides";
import { sampleRoute } from "./sampleRoute";

export function prepareWheels(
  route: IRoute,
  rig: IAutoMovieEntity.IPrepared,
  gear: IEntityClock.IInputs["gear"],
  height: number | undefined,
  independent: ReadonlySet<string>,
  slips?: readonly IAutoMovieMotionVehicleDrive.ISlip[],
) {
  // A single axle guided directly at its root has precisely the same
  // no-slip wheel rates as a differential pair, including on an arc.
  const axle = gear?.type === "towed" ? gear.axle : undefined;
  if (axle && gear?.type === "towed" && !gear.front && gear.axle.x === 0 && gear.axle.z === 0 &&
      gear.axle.y > 0 && gear.wheels.every((wheel) => wheel.radius === axle.y))
    gear = { type: "differential", rear: 0, wheels: gear.wheels };
  if (!gear || (gear.type !== "ackermann" && gear.type !== "differential") ||
      !(gear.rear >=
        0) || !gear.wheels.length || (height !== undefined &&
        !Number.isFinite(height))) return null;
  const steering = gear.type === "ackermann" ? gear : null;
  if (steering && (!(steering.ratio > 0 && steering.lock > 0 && steering.wheelbase > 0 &&
      steering.track >= 0) || steering.suspension))
    return null;
  const joints = new Map(
    rig.entity.rig.bones.map(({ bone, joint }) => [bone, joint]),
  );
  const owned = new Set(independent);
  const column = steering && joints.get(steering.column);
  const limit = { min: -Infinity, max: Infinity };
  if (steering) {
    if (
      column?.type !== "revolute" ||
      column.coupling ||
      owned.has(steering.column)
    )
      return null;
    owned.add(steering.column);
    limit.min = Math.max(-steering.lock, column.limit.min) / steering.ratio;
    limit.max = Math.min(steering.lock, column.limit.max) / steering.ratio;
    if (steering.resistance && !(steering.resistance.drag >= 0 && steering.resistance.rolling >= 0 &&
        Number.isFinite(steering.resistance.drag + steering.resistance.rolling))) return null;
    for (const pedal of [steering.accelerator, steering.brake]) {
      if (!pedal) continue;
      const joint = joints.get(pedal.link);
      if (!(pedal.acceleration > 0 && Number.isFinite(pedal.acceleration)) ||
          !Number.isFinite(pedal.travel) || !Number.isFinite(pedal.hold ?? 0) ||
          !joint || (joint.type !== "revolute" && joint.type !== "prismatic") ||
          joint.coupling || owned.has(pedal.link) ||
          Math.min(0, pedal.travel, pedal.hold ?? 0) < joint.limit.min ||
          Math.max(0, pedal.travel, pedal.hold ?? 0) > joint.limit.max) return null;
      owned.add(pedal.link);
    }
  }
  const neutral: Pose = {
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    links: {},
    travels: {},
  };
  if (gear.wheels.some(({ spin }) => !joints.has(spin))) return null;
  const rest = rig.links!(gear.wheels.map((wheel) => wheel.spin))(neutral);
  interface IStation {
    spin: string;
    steer?: string;
    steered: boolean;
    x: number;
    z: number;
    radius: number;
  }
  const stations: IStation[] = [];
  for (const { spin, steer, radius, strut } of gear.wheels) {
    const joint = joints.get(spin);
    if (!rest[spin] || !(radius > 0 &&
      Number.isFinite(radius)) || joint?.type !== "continuous" || joint.coupling ||
        owned.has(spin) || strut !== undefined) return null;
    owned.add(spin);
    const { x, z } = rest[spin]!.position;
    const yaw = steer === undefined ? undefined : joints.get(steer);
    if (steer !== undefined) {
      if (!steering || yaw?.type !== "revolute" || owned.has(steer))
        return null;
      owned.add(steer);
      limit.min = Math.max(limit.min, yaw.limit.min);
      limit.max = Math.min(limit.max, yaw.limit.max);
    }
    stations.push({
      spin,
      steer: yaw?.type === "revolute" && yaw.coupling ? undefined : steer,
      steered: steer !== undefined,
      x,
      z,
      radius,
    });
  }
  const slide = slips?.length && steering
    ? prepareSlides(route, slips, steering.wheelbase, limit)
    : undefined;
  if (slips?.length && !slide) return null;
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
      const value: number = Math.atan2(k * steering.wheelbase, rear) *
        R.RAD2DEG *
        steering.ratio;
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
      const rate: number = sign * (steering && wheel.steered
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
  function spinAt(sample: IRoute.ISample, i: number, delta = 0): number {
    const wheel = stations[i]!;
    const row = rows[sample.index]!;
    const distance: number = (wheel.steered ? 0 : delta) + row.offsets[i]! + sample.distance * row.rates[i]! -
      (route.legs[sample.index]!.profile.type === "cubic" ? wheel.x * (sample.yaw - route.legs[0]!.yaw) : 0);
    return distance / wheel.radius * R.RAD2DEG;
  }
  function place(sample: IRoute.ISample, angle = 0): Frame {
    const { frame } = sample;
    const yaw: number = rows[sample.index]!.yaw * R.RAD2DEG + angle;
    return {
      position: height === undefined
        ? frame.position
        : { ...frame.position, y: height },
      rotation: yaw
        ? Q.multiply(frame.rotation, R.axisAngle({ x: 0, y: 1, z: 0 }, yaw))
        : frame.rotation,
    };
  }
  function pose(t: number, travels: Record<string, number>): Pose {
    const sample = sampleRoute(route, t);
    const slip = slide?.(sample);
    Object.assign(travels, rows[sample.index]!.angles);
    if (slip?.yaw && steering) {
      travels[steering.column] = -slip.yaw * steering.ratio;
      for (const wheel of stations)
        if (wheel.steer) travels[wheel.steer] = -slip.yaw;
    }
    if (steering) {
      // Chrono b9c74569 src/chrono_vehicle/ChChassis.cpp:249-261
      // and wheeled_vehicle/tire/ChTMeasyTire.cpp:259-261. The sheet
      // gives rolling force per normal load and drag per mass directly.
      const { resistance, accelerator, brake } = steering;
      const load: number = !resistance || sample.speed === 0 ? 0 :
        resistance.rolling * AutoMovieGeometryGravity.STANDARD + resistance.drag * sample.speed * sample.speed;
      const demand: number = sample.acceleration + load;
      const held: boolean = sample.speed === 0 && sample.acceleration === 0;
      if (accelerator) travels[accelerator.link] = held ? (accelerator.hold ?? 0) :
        accelerator.travel * Math.max(0, Math.min(1, demand / accelerator.acceleration));
      if (brake) travels[brake.link] = held ? (brake.hold ?? 0) :
        brake.travel * Math.max(0, Math.min(1, -demand / brake.acceleration));
    }
    for (const [i, wheel] of stations.entries())
      travels[wheel.spin] =
      spinAt(sample, i, slip?.delta);
    return {
      root: place(sample, slip?.yaw),
      travels: { ...travels },
      links: {},
    };
  }
  const cycles: IAutoMovieMotionCycle[] = stations.map((
    { spin, radius },
    i,
  ) => {
    function turns(t: number): number {
      const sample = sampleRoute(route, t);
      return spinAt(sample, i, slide?.(sample).delta) / 360;
    }
    return {
      name: spin, count: (t) => Math.floor(Math.abs(turns(t))),
      phase: (t) => { const angle: number = turns(t); return angle - Math.floor(angle); },
      period: (t) => {
        const sample = sampleRoute(route, t);
        const correction: number = route.legs[sample.index]!.profile.type === "cubic"
          ? stations[i]!.x * sample.yawRate : 0;
        const rate = stations[i]!.steered ? 1 : (slide?.(sample).rate ?? 1);
        return 2 * Math.PI * radius / Math.abs(sample.speed * rate * rows[sample.index]!.rates[i]! - correction);
      },
      footfalls: () => [],
    };
  });
  return {
    cycles,
    pose,
    root: (t: number): Frame => {
      const sample = sampleRoute(route, t);
      return place(sample, slide?.(sample).yaw);
    },
  };
}
