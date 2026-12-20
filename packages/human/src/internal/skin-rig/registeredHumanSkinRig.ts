import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform as R,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanHumanoid } from "../model/humanHumanoid";
import { humanJointAxes } from "../model/humanJointAxes";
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
    const station: IAutoMovieHumanSharedSkeleton.IStation | undefined = native.get(bone);
    if (!station) throw new Error(`No registered bind station for ${bone}.`);
    const position: IAutoMovieVector3 = chart(station.position);
    const x: IAutoMovieVector3 = chart(station.transverse);
    const y: IAutoMovieVector3 = chart(station.tangent);
    const rotation: IAutoMovieQuaternion = AutoMovieGeometryMath.quaternionFromBasis(x, y, V.cross(x, y));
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
    { ...skeleton, centerlines: bind }, id,
  );
  for (const { bone, carrier } of projection.joints) {
    if (bone !== "leftHalluxProximal" && bone !== "rightHalluxProximal") continue;
    bindings.set(carrier, { ...bindings.get(bone)!, joint: carrier });
    jointPositions.set(carrier, jointPositions.get(bone)!);
  }
  const controls: ReturnType<typeof humanJointAxes> = humanJointAxes();
  const jointAxes: IRegisteredHumanSkinRig["jointAxes"] = {};
  const bones: IAutoMovieBone[] = [];
  function pivotPosition(name: AutoMovieSkinJoint): IAutoMovieVector3 {
    const [x, y, z] = jointPositions.get(name)!;
    return { x, y, z };
  }
  for (const entry of projection.skeleton.bones) {
    const { pivot, inverseBind } = bindings.get(entry.bone)!;
    const channels: IAutoMovieHumanJointTable.IAxis[] | undefined = controls.get(pivot);
    // The normalized mesh starts in the native posture. Direct-parent
    // translations on the shared skeleton describe T and are only correct
    // there. Rebase each native pivot against its retained motion parent.
    const point = pivotPosition(entry.bone);
    const translation = entry.parent === null ? point : V.subtract(point, pivotPosition(entry.parent));
    const bone: IAutoMovieBone = {
      ...entry, rest: { ...entry.rest, translation },
    };
    if (channels) {
      // Read canonical axes in the native mesh basis. In particular the
      // elbow and knee bakes require their sourced flexion axes and limits.
      const local: ReturnType<typeof R.prepareLocalDirection> = R.prepareLocalDirection(inverseBind);
      const axes: IAutoMovieJointAxes = AutoMovieGeometryHumanoidJointAxes[entry.bone] ??
        AutoMovieGeometryDefaultJointAxes;
      const mapped: IAutoMovieJointAxes = {
        ...axes, flexion: local(axes.flexion), abduction: local(axes.abduction), twist: local(axes.twist),
      };
      const constraint: IAutoMovieJointConstraint = { flexion: null, abduction: null, twist: null };
      for (const { channel, range, direction } of channels) {
        if (channel === "forward" || channel === "lateral") continue;
        mapped[channel] = local(direction);
        if (range) constraint[channel] = { min: range.min, max: range.max };
      }
      jointAxes[entry.bone] = mapped;
      bone.axes = mapped;
      bone.constraint = constraint;
    }
    bones.push(bone);
  }
  return {
    bindings, jointPositions, bilateral: true,
    skeleton: { id, bones }, jointAxes, restFrames: {},
  };
}
