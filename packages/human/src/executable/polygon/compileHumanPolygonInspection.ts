import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMovieHumanPoseProjection,
  IAutoMovieModelProducts,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import { takeHumanProduct } from "../takeHumanProduct";
import type {
  IHumanPolygonCompiled,
  IHumanPolygonResolvedJoint,
} from "./IHumanPolygonInspection";

/**
 * Compile one `IAutoMovieHumanInput` through a single `AutoMovieCompiler`
 * session so the production polygon figure and the skeleton overlay read the
 * exact same shared skeleton, humanoid carrier map, bind calipers and rings.
 */
export function compileHumanPolygonInspection(
  declaration: IAutoMovieHumanInput,
  label: string,
): IHumanPolygonCompiled {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const replaced = compiler.replace([declaration]);
    if (!replaced.success)
      throw new Error(`Cannot register human "${declaration.id}".`, { cause: replaced.errors });

    const ref = { target: "human" as const, id: declaration.id };
    const named = (part: string): string => `${part} of "${declaration.id}"`;
    const skeleton = takeHumanProduct(named("the shared skeleton"), compiler.model.product(ref, { type: "skeleton" }));
    const humanoid = takeHumanProduct(named("the humanoid rig"), compiler.model.product(ref, { type: "humanoid" }));
    const bind = takeHumanProduct(named("the polygon bind"), compiler.model.product(ref, { type: "polygonBind" }));
    const jointTable = takeHumanProduct(named("the joint table"), compiler.model.product(ref, { type: "jointTable" }));
    const rings = takeHumanProduct(named("the polygon rings"), AutoMovieHumanModel.rings(bind));

    const topology = AutoMovieGeometryKinematicsOperations.indexSkeletonTopology(
      humanoid.skeleton,
    );
    const resolvePose = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      humanoid.skeleton,
      AutoMovieGeometryHumanoidJointAxes,
      AutoMovieHumanoidRestFrame,
      topology,
    );
    const display = AutoMovieHumanModel.prepareDisplay(humanoid, bind);

    // Precompute rest world origins for each carrier so every anatomical joint
    // (including collapsed joints like atlas, scapula, subtalar, midfoot and
    // toes) and terminal tip transforms from the SAME resolved carrier frame.
    const carrierRest: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
    for (const bone of humanoid.skeleton.bones) {
      const origin: IAutoMovieVector3 =
        bone.parent === null
          ? bone.rest.translation
          : V.add(carrierRest.get(bone.parent)!, bone.rest.translation);
      carrierRest.set(bone.bone, origin);
    }

    const jointByName: Map<
      string,
      IAutoMovieModelProducts.IHumanoid["joints"][number]
    > = new Map(humanoid.joints.map((joint) => [joint.bone, joint]));
    const restLengths: Map<AutoMovieHumanJointName, number> = new Map(
      skeleton.bones.map((entry) => [entry.bone, entry.length]),
    );

    const neutralPose: IAutoMoviePose = {
      skeleton: humanoid.skeleton.id,
      root: null,
      joints: [],
    };

    function resolveRig(pose?: IAutoMoviePose): IAutoMovieResolvedBones {
      const posed = resolvePose(pose ?? neutralPose);
      return AutoMovieGeometryKinematicsOperations.indexResolvedBones(posed);
    }

    function resolveSharedJoints(
      resolved: IAutoMovieResolvedBones,
    ): readonly IHumanPolygonResolvedJoint[] {
      return skeleton.bones.map((entry): IHumanPolygonResolvedJoint => {
        const info = jointByName.get(entry.bone);
        if (!info)
          throw new Error(`Missing humanoid mapping for shared bone ${entry.bone}.`);
        const carrierSlot = resolved[AutoMovieGeometryBoneIndex[info.carrier]];
        if (!carrierSlot || carrierSlot.bone !== info.carrier)
          throw new Error(`Missing resolved carrier ${info.carrier} for ${entry.bone}.`);

        const carrierOrigin: IAutoMovieVector3 = carrierRest.get(info.carrier)!;
        const restPos: IAutoMovieVector3 = {
          x: info.position[0],
          y: info.position[1],
          z: info.position[2],
        };
        const localOffset: IAutoMovieVector3 = V.subtract(restPos, carrierOrigin);
        const worldPosition: IAutoMovieVector3 = V.add(
          carrierSlot.worldPosition,
          Q.rotateVector(carrierSlot.worldRotation, localOffset),
        );

        let worldTip: IAutoMovieVector3 | null = null;
        if (info.tip !== null) {
          const tipRest: IAutoMovieVector3 = {
            x: info.tip[0],
            y: info.tip[1],
            z: info.tip[2],
          };
          const tipOffset: IAutoMovieVector3 = V.subtract(tipRest, carrierOrigin);
          worldTip = V.add(
            carrierSlot.worldPosition,
            Q.rotateVector(carrierSlot.worldRotation, tipOffset),
          );
        }

        return {
          bone: entry.bone,
          parent: entry.parent,
          carrier: info.carrier,
          position: worldPosition,
          rotation: carrierSlot.worldRotation,
          tip: worldTip,
          restLength: restLengths.get(entry.bone)!,
        };
      });
    }

    function polygonModules(
      pose?: IAutoMoviePose,
    ): readonly IAutoMovieModelProducts.IPolygonModule[] {
      return takeHumanProduct(named("the polygon modules"), compiler.model.product(ref, {
        type: "polygonModules",
        ...(pose === undefined ? {} : { pose }),
      }));
    }

    function kinematics(
      pose: IAutoMovieHumanInput.IPose,
    ): IAutoMovieHumanPoseProjection {
      return takeHumanProduct(named("the kinematics"), compiler.model.product(ref, { type: "kinematics", pose }));
    }

    return {
      id: declaration.id,
      label,
      skeleton,
      humanoid,
      bind,
      jointTable,
      rings,
      resolveRig,
      displayPlacements: (resolved) => display.posed(resolved),
      resolveSharedJoints,
      polygonModules,
      kinematics,
      close: (): void => compiler.close(),
    };
  } catch (error) {
    compiler.close();
    throw error;
  }
}
