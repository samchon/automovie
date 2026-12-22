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
import { prepareBoneRates } from "./prepareBoneRates";

interface IPosture {
  read(time: number, left: boolean): { joints: readonly IAutoMovieJointPose[] };
  /** Degrees per second of the joints that `read` gives. */
  jointRates(time: number, left: boolean): readonly IAutoMovieJointPose[];
}

/**
 * Reduce the posed segments to one mass, centre and inertia by time, whatever
 * momentum the body leaves the ground with. Angular momentum is measured about
 * the moving centre, including both orbital and intrinsic spin terms.
 * Drake a09e193 multibody/tree/multibody_tree.cc:3058-3106 and
 * multibody/plant/test/multibody_plant_momentum_energy_test.cc:104-114.
 *
 * @param posture The joints that change, by time; a body of one shape when null.
 * @param end The last second, at which the body still moves as it did before.
 */
export function aerialMassHistory(
  rig: IRig,
  entered: readonly IAutoMovieJointPose[],
  posture: IPosture | null,
  end: number,
): ((time: number) => Momentum.IFreeFlightInertiaSample) | null {
  const { resolve, skeleton, segments } = rig;
  if (!resolve || !skeleton || !segments?.segments.length) return null;
  const names = new Map<string, AutoMovieHumanoidBone>(skeleton.bones.map(({ bone }) => [bone, bone]));
  const model: IAutoMovieResolveCenterOfMass.IModel = { mass: 0, segments: [] };
  for (const segment of segments.segments) {
    const bone = names.get(segment.bone);
    if (!bone) return null;
    model.mass += segment.mass;
    model.segments.push({ bone, mass: segment.mass, point: segment.centerOfMass,
      axes: segment.inertiaRotation, inertia: segment.inertia });
  }
  const pose = Momentum.prepareResolveMomentumPose(model);
  const momentum = Momentum.prepareResolveMomentumRates(model);
  const boneRates = prepareBoneRates(skeleton);
  const tensor = Inertia.preparePhysicalInertiaTensor(model.segments);
  const rest = new Map(entered.map((joint) => [joint.bone, joint]));
  function sample(
    { parts, centre }: ReturnType<typeof pose>,
    relative: Vector,
    velocity: Vector,
  ): Momentum.IFreeFlightInertiaSample {
    const matrix = tensor(parts, centre);
    const column = (i: number): [number, number, number] => [matrix[0]![i]!, matrix[1]![i]!, matrix[2]![i]!];
    const x = column(0), y = column(1), z = column(2);
    // Segments with a volume of their own have a positive definite inertia.
    const inverse = (unit: [number, number, number]) => Solid.solve3(x, y, z, unit)!;
    const ix = inverse([1, 0, 0]), iy = inverse([0, 1, 0]), iz = inverse([0, 0, 1]);
    return { centre, relative, velocity, solve: (v) => ({
      x: ix[0] * v.x + iy[0] * v.y + iz[0] * v.z,
      y: ix[1] * v.x + iy[1] * v.y + iz[1] * v.z,
      z: ix[2] * v.x + iy[2] * v.y + iz[2] * v.z,
    }) };
  }
  if (!posture) {
    const zero: Vector = { x: 0, y: 0, z: 0 };
    const still = sample(pose(resolve({ skeleton: skeleton.id, root: null, joints: [...entered] })), zero, zero);
    return () => still;
  }
  return (time) => {
    const left: boolean = time === end;
    const joints = new Map(rest);
    for (const joint of posture.read(time, left).joints) joints.set(joint.bone, joint);
    const list = [...joints.values()];
    const bones = resolve({ skeleton: skeleton.id, root: null, joints: list });
    const body = pose(bones);
    const { angular, velocity } = momentum(body, bones, boneRates(bones, list, posture.jointRates(time, left)));
    return sample(body, angular, velocity);
  };
}
