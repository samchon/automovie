import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform as R,
  AutoMovieGeometryVector3 as V,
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
import type { IHumanSkinPivot } from "../skin-weights/IHumanSkinPivot";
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
      V.cross(x, y),
    );
    // Mesh -> anatomical station -> joint in T, to multiply by the current joint transform.
    const inverseBind: IAutoMovieRigidTransform = R.prepareCompose({
      position: anatomicalToRest.translation, rotation: anatomicalToRest.rotation,
    })(R.inverse({ position, rotation }));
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
      : V.subtract(point, pivotPosition(entry.parent));
    const bone: IHumanBone = {
      ...entry,
      rest: { ...entry.rest, translation },
    };
    bones.push(bone);
  }
  return {
    bindings,
    jointPositions,
    pivots: pivotsOf(projection.joints, chart),
    humanoid: { bones: [...projection.bones] },
    skeleton: { id, bones },
  };
}

/**
 * List the joints from which a carrier moves several branches, such as the toes of a foot.
 *
 * A branch starts at a joint whose parent has another carrier, and runs through the joints that
 * follow it to the measured tip. A carrier with one branch needs no pivot beside itself.
 */
function pivotsOf(
  joints: IHumanHumanoid["joints"],
  chart: (point: IAutoMovieVector3) => IAutoMovieVector3,
): readonly IHumanSkinPivot[] {
  const place = (
    [x, y, z]: Readonly<AutoMovieVector3Tuple>,
  ): IAutoMovieVector3 => chart({ x, y, z });
  const carriers: ReadonlyMap<string, string> = new Map(
    joints.map(({ bone, carrier }): [string, string] => [bone, carrier]),
  );
  /** The branch of each joint. */
  const branches: Map<string, IBranch> = new Map();
  for (const { bone, parent, carrier, position, tip } of joints) {
    if (parent === null) continue;
    const above: string = carriers.get(parent)!;
    const branch: IBranch | undefined = above === carrier
      ? branches.get(parent)
      : { bone, carrier, parent: above, path: [] };
    if (!branch) continue;
    branches.set(bone, branch);
    branch.path.push(place(position), ...tip === null ? [] : [place(tip)]);
  }
  const all: readonly IHumanSkinPivot[] = [...new Set(branches.values())];
  return all.filter(
    ({ carrier }) => all.filter((other) => other.carrier === carrier).length > 1,
  );
}

/** A pivot whose way still grows. */
interface IBranch extends IHumanSkinPivot {
  readonly path: IAutoMovieVector3[];
}
