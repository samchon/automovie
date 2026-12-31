import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHumanoid } from "../model/IHumanHumanoid";
import { humanHumanoid } from "../model/humanHumanoid";
import { collectHumanSkinPivots } from "./collectHumanSkinPivots";
import type { IHumanBone } from "./IHumanBone";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";

/**
 * Place the joints of a skeleton in the posture of its skin.
 *
 * The bind and the skeleton are read by the names of the joints, since the two
 * surveys can arrive in different orders.
 *
 * @reference [Momentum](https://github.com/facebookresearch/momentum): how linear skinning
 *   multiplies an inverse bind by the joint's transform
 */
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
  const bindings: Map<string, IAutoMovieModelProducts.IBindJoint> = new Map();
  const jointPositions: Map<string, AutoMovieVector3Tuple> = new Map();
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
      AutoMovieGeometryVector3.cross(x, y),
    );
    // Mesh -> anatomical station -> joint in T, to multiply by the current joint transform.
    const inverseBind: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose({
      position: anatomicalToRest.translation, rotation: anatomicalToRest.rotation,
    })(AutoMovieGeometryRigidTransform.inverse({ position, rotation }));
    bindings.set(bone, { joint: bone, pivot: bone, inverseBind });
    jointPositions.set(bone, [position.x, position.y, position.z]);
  }
  // The transfer and face solvers use axes parallel to the neutral mesh.
  // Project the same native stations onto the motion carriers without a fit.
  const projection: IHumanHumanoid = humanHumanoid({
    ...skeleton,
    centerlines: bind,
  });
  // A carrier that is no joint of the anatomy stands where the first joint that it moves does.
  for (const { bone, carrier } of projection.joints) {
    if (bindings.has(carrier)) continue;
    bindings.set(carrier, { ...bindings.get(bone)!, joint: carrier });
    jointPositions.set(carrier, jointPositions.get(bone)!);
  }
  const bones: IHumanBone[] = [];
  function pivotPosition(name: string): IAutoMovieVector3 {
    const [x, y, z] = jointPositions.get(name)!;
    return { x, y, z };
  }
  // The axes of a digit belong to T too. The skin's own are derived in its posture.
  for (const { axes: _axes, ...entry } of projection.bones) {
    // The normalized mesh starts in the native posture. Direct-parent
    // translations on the shared skeleton describe T and are only correct
    // there. Rebase each native pivot against its retained motion parent.
    const point = pivotPosition(entry.bone);
    const translation = entry.parent === null
      ? point
      : AutoMovieGeometryVector3.subtract(point, pivotPosition(entry.parent));
    const bone: IHumanBone = {
      ...entry,
      rest: { ...entry.rest, translation },
    };
    bones.push(bone);
  }
  return {
    bindings,
    jointPositions,
    pivots: collectHumanSkinPivots(projection.joints, chart),
    humanoid: { bones: [...projection.bones] },
    skeleton: { id, bones },
  };
}
