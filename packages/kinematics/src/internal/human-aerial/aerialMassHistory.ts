import {
  AutoMovieGeometryPhysicalInertiaOperations as Inertia,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometrySolidVector as Solid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsMomentumOperations as Momentum } from "@automovie/physics";

import type { IRig } from "../performance/retainedRigs";

/**
 * Reduce posed segments once per integration stage, independently of the
 * takeoff momentum used by each trial. Angular momentum is measured about
 * the moving centre, including both orbital and intrinsic spin terms.
 * Drake a09e193 multibody/tree/multibody_tree.cc:3058-3106 and
 * multibody/plant/test/multibody_plant_momentum_energy_test.cc:104-114.
 */
export function aerialMassHistory(
  rig: IRig,
  entered: readonly IAutoMovieJointPose[],
  posture: IPosture | null,
  start: number,
  end: number,
) {
  const { resolve, skeleton, segments } = rig;
  if (!resolve || !skeleton || !segments?.segments.length) return null;
  const names = new Map<string, AutoMovieHumanoidBone>(
    skeleton.bones.map(({ bone }) => [bone, bone]),
  );
  const model: IAutoMovieResolveCenterOfMass.IModel = {
    mass: segments.mass,
    segments: [],
  };
  for (const segment of segments.segments) {
    const bone = names.get(segment.bone);
    if (!bone) return null;
    model.segments.push({
      bone,
      mass: segment.mass,
      point: segment.centerOfMass,
      axes: segment.inertiaRotation,
      inertia: segment.inertia,
    });
  }
  const pose = Momentum.prepareResolveMomentumPose(model);
  const between = Momentum.prepareResolveMomentumBetween(model);
  const tensor = Inertia.preparePhysicalInertiaTensor(model.segments);
  const rest = new Map(entered.map((joint) => [joint.bone, joint]));
  function body(time: number) {
    const joints = new Map(rest);
    for (const joint of posture?.read(time, false).joints ??
      [])
      joints.set(joint.bone, joint);
    return pose(
      resolve!({
        skeleton: skeleton!.id,
        root: null,
        joints: [...joints.values()],
      }),
    );
  }
  // A shoulder swing can leave the release pose distinct from touchdown.
  const standing = body(start);
  const arrival = posture ? body(end) : standing;
  const closed = posture?.times.length === 4 ? posture.times[1] : undefined;
  const opened = posture?.times[2];
  const held = closed === undefined ? undefined : body(closed);
  const zero: Vector = { x: 0, y: 0, z: 0 };
  function sample(time: number) {
    const fixed = !posture || time === start
      ? standing
      : time === end
        ? arrival
        : closed !== undefined && opened !== undefined && time >= closed && time <= opened
          ? held
          : undefined;
    const posed = fixed ?? body(time);
    const matrix = tensor(posed.parts, posed.centre);
    const column = (i: number): [number, number, number] => [
      matrix[0]![i]!,
      matrix[1]![i]!,
      matrix[2]![i]!,
    ];
    const x = column(0), y = column(1), z = column(2);
    const inverse = ([a, b, c]: [number, number, number]) => Solid.solve3(
      x,
      y,
      z,
      [a, b, c],
    );
    const ix = inverse([1, 0, 0]), iy = inverse([0, 1, 0]), iz = inverse([0, 0, 1]);
    if (!ix || !iy || !iz) return null;
    function solve(v: Vector): Vector {
      return {
        x: ix![0] * v.x + iy![0] * v.y + iz![0] * v.z,
        y: ix![1] * v.x + iy![1] * v.y + iz![1] * v.z,
        z: ix![2] * v.x + iy![2] * v.y + iz![2] * v.z,
      };
    }
    if (fixed)
      return { centre: posed.centre, relative: zero, velocity: zero, solve };
    // c86e551ac2 MotionAirborneRotation.DELTA (seconds), shortened only
    // to keep the centred difference inside the declared flight.
    const d = Math.min(1e-3, time - start, end - time);
    const a = time - d, b = time + d;
    if (a >= time || time >= b) return null;
    const { angular, velocity } = between(body(a), body(b), b - a);
    // Detects arithmetic overflow in the centred finite-difference momentum rate.
    return !MathOps.overflowsBinary64(V.length(angular) + V.length(velocity))
      ? { centre: posed.centre, relative: angular, velocity, solve }
      : null;
  }
  const open = sample(start);
  const tucked = closed === undefined ? undefined : sample(closed);
  const finish = posture ? sample(end) : open;
  return (time: number) => !posture || time === start
    ? open
    : time === end
      ? finish
      : closed !== undefined && opened !== undefined && time >= closed && time <= opened
        ? tucked
        : sample(time);
}

interface IPosture {
  readonly times: readonly number[];
  read(time: number, left: boolean): { joints: readonly IAutoMovieJointPose[] };
}
