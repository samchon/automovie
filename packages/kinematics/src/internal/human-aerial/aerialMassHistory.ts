import {
  AutoMovieGeometryPhysicalInertiaOperations as Inertia,
  AutoMovieGeometrySolidVector as Solid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsMomentumOperations as Momentum } from "@automovie/physics";

import type { IRig } from "../performance/retainedRigs";

interface IPosture {
  readonly times: readonly number[];
  read(time: number, left: boolean): { joints: readonly IAutoMovieJointPose[] };
}

/**
 * Reduce the posed segments to one mass, centre and inertia by time, whatever
 * momentum the body leaves the ground with. Angular momentum is measured about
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
): ((time: number) => Momentum.IFreeFlightInertiaSample) | null {
  const { resolve, skeleton, segments } = rig;
  if (!resolve || !skeleton || !segments?.segments.length) return null;
  const names = new Map<string, AutoMovieHumanoidBone>(skeleton.bones.map(({ bone }) => [bone, bone]));
  const model: IAutoMovieResolveCenterOfMass.IModel = { mass: segments.mass, segments: [] };
  for (const segment of segments.segments) {
    const bone = names.get(segment.bone);
    if (!bone) return null;
    model.segments.push({ bone, mass: segment.mass, point: segment.centerOfMass,
      axes: segment.inertiaRotation, inertia: segment.inertia });
  }
  const pose = Momentum.prepareResolveMomentumPose(model);
  const between = Momentum.prepareResolveMomentumBetween(model);
  const tensor = Inertia.preparePhysicalInertiaTensor(model.segments);
  const rest = new Map(entered.map((joint) => [joint.bone, joint]));
  function body(time: number) {
    const joints = new Map(rest);
    for (const joint of posture?.read(time, false).joints ?? []) joints.set(joint.bone, joint);
    return pose(resolve!({ skeleton: skeleton!.id, root: null, joints: [...joints.values()] }));
  }
  const zero: Vector = { x: 0, y: 0, z: 0 };
  // The body rests in its shape where it leaves, where it arrives and between
  // the two keys of a shape that it holds.
  function still(time: number) {
    return sample(body(time));
  }
  const open = still(start);
  const [, closed, opened] = posture?.times.length === 4 ? posture.times : [];
  const finish = posture ? still(end) : open;
  const held = closed === undefined ? undefined : still(closed);
  function sample(posed: ReturnType<typeof body>, relative = zero, velocity = zero): Momentum.IFreeFlightInertiaSample {
    const matrix = tensor(posed.parts, posed.centre);
    const column = (i: number): [number, number, number] => [matrix[0]![i]!, matrix[1]![i]!, matrix[2]![i]!];
    const x = column(0), y = column(1), z = column(2);
    // Segments with a volume of their own have a positive definite inertia.
    const inverse = (unit: [number, number, number]) => Solid.solve3(x, y, z, unit)!;
    const ix = inverse([1, 0, 0]), iy = inverse([0, 1, 0]), iz = inverse([0, 0, 1]);
    return { centre: posed.centre, relative, velocity, solve: (v) => ({
      x: ix[0] * v.x + iy[0] * v.y + iz[0] * v.z,
      y: ix[1] * v.x + iy[1] * v.y + iz[1] * v.z,
      z: ix[2] * v.x + iy[2] * v.y + iz[2] * v.z,
    }) };
  }
  return (time) => {
    if (!posture || time === start) return open;
    if (time === end) return finish;
    if (held && closed! <= time && time <= opened!) return held;
    // c86e551ac2 MotionAirborneRotation.DELTA (seconds), shortened only
    // to keep the centred difference inside the declared flight.
    const d = Math.min(1e-3, time - start, end - time);
    const { angular, velocity } = between(body(time - d), body(time + d), 2 * d);
    return sample(body(time), angular, velocity);
  };
}
