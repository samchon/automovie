import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieVehicleTwoWheel,
  IAutoMovieMotionTrajectory as Path,
} from "@automovie/interface";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";
import { planTrajectory } from "../motion-path/timing/planTrajectory";
import { routeIndex } from "./routeIndex";

/** A level, rigid-fork single track with an optional fixed-ratio chain. */
export function prepareSingleTrack(
  course: Path.ITrajectory | Path.ITimed,
  prepared: Path.IPlan | undefined,
  rig: IAutoMovieEntity.IPrepared,
  gear: IAutoMovieVehicleTwoWheel,
  height: number | undefined,
  independent: ReadonlySet<string>,
) {
  const { rear, wheelbase, chain, wheels } = gear;
  if (course.kind === "timed" || course.legs.some((leg) => leg.rise || leg.reverse) ||
      gear.fork !== undefined || gear.height !== undefined || gear.tyre || !(gear.lean >
        0) ||
      !(rear >= 0 &&
        wheelbase > 0 &&
        Number.isFinite(rear + wheelbase + gear.lean)) ||
      (height !== undefined && !Number.isFinite(height))) return null;
  if (!prepared) {
    const result = planTrajectory(course);
    if (!result.success) return null;
    prepared = result.value;
  }
  const plan = prepared;
  // 555588a496^ vehiclePrepareLean, knife-edge tyre. Balance gravity
  // against lateral acceleration. A moving curvature jump would snap roll.
  const lean = (v: number, k: number) => Math.atan(v * v * k / Gravity.STANDARD) *
    R.RAD2DEG;
  if (plan.steps.some((step) => step.speed > 0) || plan.bends.some((
    { radius, speed },
  ) =>
    !(radius > rear && lean(speed, 1 / radius) <= gear.lean))) return null;
  const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  function frame(
    { placement, speed, curvature }: Path.IState,
  ): IAutoMovieRigidTransform {
    const position = { ...placement.translation };
    if (height !== undefined) position.y = height;
    return {
      position,
      rotation: Q.multiply(placement.rotation, roll(-lean(speed, curvature))),
    };
  }
  const root = (time: number) => frame(plan.at(time));
  const cycles: IAutoMovieMotionCycle[] = [];
  if (wheels.length === 0 && !chain)
    return { root, cycles, pose: (
      time: number,
      travels: Record<string, number>,
    ) =>
      ({ root: root(time), travels: { ...travels }, links: {} }) };
  const joints = new Map(
    rig.entity.rig.bones.map(({ bone, joint }) => [bone, joint]),
  );
  const owned = new Set(independent);
  function drive(name: string): boolean {
    const joint = joints.get(name);
    if (joint?.type !== "continuous" || joint.coupling || owned.has(name))
      return false;
    owned.add(name);
    return true;
  }
  if (wheels.length !== 2 || wheels.some((wheel) => wheel.steer !== undefined || wheel.strut !== undefined ||
      !(wheel.radius > 0 && Number.isFinite(wheel.radius)) || !drive(wheel.spin))) return null;
  const positions = rig.links!(wheels.map((wheel) => wheel.spin))({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    travels: {},
    links: {},
  });
  const [a, b] = [wheels[0]!, wheels[1]!];
  const dz = positions[a.spin]!.position.z - positions[b.spin]!.position.z;
  if (!dz) return null;
  const [back, front] = dz > 0 ? [b, a] : [a, b];
  let ratio = 0;
  if (chain) {
    const pair = chain.gears[0];
    if (chain.driven !== back.spin || !drive(chain.crank) || chain.strike !== undefined ||
        chain.gears.length !== 1 || !pair || !Number.isSafeInteger(pair.sprocket) || pair.sprocket <= 0 ||
        !Number.isSafeInteger(pair.chainring) || pair.chainring <= 0) return null;
    ratio = pair.sprocket / pair.chainring;
  }

  // Rajamani, Vehicle Dynamics and Control (2006), section 2.2. Scale wheel
  // distances by the radii around the rear axle's instantaneous centre.
  // Accumulate both wheels together. Only a varying curvature needs quadrature.
  function rates(k: number): [number, number] {
    const p = rear * k;
    const r = Math.sqrt((1 - p) * (1 + p));
    return [r, Math.hypot(r, wheelbase * k)];
  }
  function integrate(from: number, to: number): [number, number] {
    const half = (to - from) / 2;
    let r = 0, f = 0;
    for (const [node, weight] of GAUSS_LEGENDRE_10) {
      const sample = plan.at(from + half * (1 + node));
      const [x, y] = rates(sample.curvature);
      r += x * weight * sample.speed;
      f += y * weight * sample.speed;
    }
    return [r * half, f * half];
  }
  const rows: { time: number; distance: number; rear: number; front: number; fixed?: [number, number] }[] = [];
  let r = 0, f = 0;
  let distance = 0;
  for (const [i, time] of plan.knots.entries()) {
    const next = plan.knots[i + 1];
    const mid = next === undefined
      ? undefined
      : plan.at(time + (next - time) / 2);
    const fixed = mid && !mid.curvatureRate && !mid.curvatureSecond
      ? rates(mid.curvature)
      : undefined;
    rows.push({ time, distance, rear: r, front: f, fixed });
    if (next === undefined) break;
    const end = plan.at(next).distance;
    if (fixed) {
      const ds = end - distance;
      r += ds * fixed[0];
      f += ds * fixed[1];
    } else {
      const [x, y] = integrate(time, next);
      r += x;
      f += y;
    }
    distance = end;
  }
  if (
    !Number.isFinite((r / back.radius * (1 + ratio) + f / front.radius) * R.RAD2DEG)
  )
    return null;
  function angles(time: number, state: Path.IState): [number, number] {
    const row = rows[routeIndex(rows, time, (item) => item.time)]!;
    const ds = state.distance - row.distance;
    const [x, y] = ds === 0
      ? [0, 0]
      : row.fixed
        ? [ds * row.fixed[0], ds * row.fixed[1]]
        : integrate(row.time, time);
    return [
      (row.rear + x) / back.radius * R.RAD2DEG,
      (row.front + y) / front.radius * R.RAD2DEG,
    ];
  }
  function cycle(name: string, index: 0 | 1, scale: number): void {
    const turns = (t: number) => angles(t, plan.at(t))[index] * scale / 360;
    cycles.push({
      name,
      count: (t) => Math.floor(turns(t)),
      phase: (t) => {
        const value = turns(t);
        return value - Math.floor(value);
      },
      period: (t) => {
        const state = plan.at(t);
        return 2 * Math.PI * (index ? front : back).radius / (state.speed * rates(state.curvature)[index] * scale);
      },
      footfalls: () => [],
    });
  }
  cycle(back.spin, 0, 1);
  cycle(front.spin, 1, 1);
  if (chain) cycle(chain.crank, 0, ratio);
  function pose(
    time: number,
    travels: Record<string, number>,
  ): IAutoMovieMotionPose {
    const state = plan.at(time);
    const [rearAngle, frontAngle] = angles(time, state);
    travels[back.spin] = rearAngle;
    travels[front.spin] = frontAngle;
    if (chain) travels[chain.crank] = rearAngle * ratio;
    return { root: frame(state), travels: { ...travels }, links: {} };
  }
  return { root, cycles, pose };
}
