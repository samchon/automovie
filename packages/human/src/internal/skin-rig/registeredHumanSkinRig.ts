import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanHumanoid } from "../model/humanHumanoid";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";

// humanBindFindings pairs paths and stations before construction. Read them
// by joint identity, since the two surveys can arrive in different orders.
export function registeredHumanSkinRig(
  skeleton: IAutoMovieHumanSharedSkeleton,
  bind: readonly IAutoMovieHumanSharedSkeleton.ILine[],
  id: string,
): IRegisteredHumanSkinRig {
  const native: Map<AutoMovieHumanJointName, IAutoMovieHumanSharedSkeleton.IStation> = new Map();
  for (const line of bind)
    for (const station of line.stations)
      for (const joint of station.joints) native.set(joint, station);

  // Construction already reflected the lateral coordinate. This proper
  // rotation changes left/up/forward to forward/up/right in metres.
  function chart(p: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: p.z, y: p.y, z: -p.x };
  }
  const bindings: Map<AutoMovieSkinJoint, IAutoMovieModelProducts.IBindJoint> = new Map();
  const jointPositions: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const { bone, anatomicalToRest } of skeleton.bones) {
    const station: IAutoMovieHumanSharedSkeleton.IStation | undefined = native.get(
      bone,
    );
    if (!station) throw new Error(`No registered bind station for ${bone}.`);
    const position: IAutoMovieVector3 = chart(station.position);
    const x: IAutoMovieVector3 = chart(station.transverse);
    const y: IAutoMovieVector3 = chart(station.tangent);
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryMath.quaternionFromBasis(
      x,
      y,
      V.cross(x, y),
    );
    // Mesh -> anatomical station -> joint in T. Multiply by the current
    // joint transform as in Momentum 2bca5d672cd6 character/linear_skinning.cpp:25-39
    // and test/character/linear_skinning_test.cpp:638-675.
    const inverseBind: IAutoMovieRigidTransform = R.prepareCompose({
      position: anatomicalToRest.translation, rotation: anatomicalToRest.rotation,
    })(R.inverse({ position, rotation }));
    bindings.set(bone, { joint: bone, pivot: bone, inverseBind });
    jointPositions.set(bone, [position.x, position.y, position.z]);
  }
  // The transfer and face solvers use axes parallel to the neutral mesh.
  // Project the same native stations onto the motion carriers without a fit.
  const projection: IAutoMovieModelProducts.IHumanoid = humanHumanoid(
    { ...skeleton, centerlines: bind },
    id,
  );
  for (const { bone, carrier } of projection.joints) {
    if (bone !== "leftHalluxProximal" && bone !== "rightHalluxProximal")
      continue;
    bindings.set(carrier, { ...bindings.get(bone)!, joint: carrier });
    jointPositions.set(carrier, jointPositions.get(bone)!);
  }
  const bones: IAutoMovieBone[] = [];
  function pivotPosition(name: AutoMovieSkinJoint): IAutoMovieVector3 {
    const [x, y, z] = jointPositions.get(name)!;
    return { x, y, z };
  }
  // The axes of a digit belong to T too. The skin's own are derived in its posture.
  for (const { axes: _axes, ...entry } of projection.skeleton.bones) {
    // The normalized mesh starts in the native posture. Direct-parent
    // translations on the shared skeleton describe T and are only correct
    // there. Rebase each native pivot against its retained motion parent.
    const point = pivotPosition(entry.bone);
    const translation = entry.parent === null
      ? point
      : V.subtract(point, pivotPosition(entry.parent));
    const bone: IAutoMovieBone = {
      ...entry,
      rest: { ...entry.rest, translation },
    };
    bones.push(bone);
  }
  return {
    bindings,
    jointPositions,
    humanoid: projection.skeleton,
    skeleton: { id, bones },
  };
}
