import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import { humanFinding } from "./humanFinding";
import { AutoMovieHumanoidJointAxes } from "../../rom/AutoMovieHumanoidJointAxes";

/**
 * Apply the canonical carrier's rest-to-pose transform to the original vertices.
 * The final exchange of X and Z also reverses every triangle exactly once.
 */
export function humanPolygonModules(
  body: IAutoMovieModelProducts.IHumanoid,
  polygon: IAutoMovieModel,
  pose?: IAutoMoviePose,
): IAutoMovieResult<IAutoMovieModelProducts["polygonModules"], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const origins = new Map<AutoMovieHumanoidBone, IAutoMovieVector3>();
  const carriers = new Map<string, AutoMovieHumanoidBone>(
    body.joints.map((joint) => [joint.bone, joint.carrier]),
  );
  const frames = new Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>();
  const modules: IAutoMovieModelProducts.IPolygonModule[] = [];
  try {
    if (pose) {
      if (pose.skeleton !== body.skeleton.id)
        throw new Error("The pose names another skeleton.");
      if (
        pose.root &&
        Object.values(pose.root.scale).some((axis) => axis !== 1)
      )
        throw new Error("Rigid polygon modules require unit scale.");
      if (pose.helpers?.length || pose.compression)
        throw new Error("Rigid polygon modules cannot express helper or chest deformation.");
      for (const { bone, parent, rest } of body.skeleton.bones)
        origins.set(bone, parent === null ? rest.translation :
          AutoMovieGeometryVector3.add(origins.get(parent)!, rest.translation));
      const seen = new Set<AutoMovieHumanoidBone>();
      for (const joint of pose.joints) {
        if (!origins.has(joint.bone) || seen.has(joint.bone))
          throw new Error(`Unknown or repeated carrier ${joint.bone}.`);
        seen.add(joint.bone);
      }
      const resolve = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
        body.skeleton,
        AutoMovieHumanoidJointAxes,
        AutoMovieHumanoidRestFrame,
      );
      for (const frame of resolve(pose)) frames.set(frame.bone, frame);
    }
    for (const part of polygon.parts) {
      const carrier = carriers.get(part.id);
      if (!carrier || part.geometry.type !== "mesh")
        throw new Error(`Unbound polygon module ${part.id}.`);
      const mesh = part.geometry.mesh;
      if (!mesh.indices) throw new Error("Missing polygon topology.");
      const positions: number[] = [];
      const indices: number[] = [];
      const frame = frames.get(carrier);
      if (pose && !frame) throw new Error(`Unreachable carrier ${carrier}.`);
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const point = {
          x: mesh.positions[i]!,
          y: mesh.positions[i + 1]!,
          z: mesh.positions[i + 2]!,
        };
        const world = frame
          ? AutoMovieGeometryVector3.add(
              frame.worldPosition,
              AutoMovieGeometryQuaternion.rotateVector(
                frame.worldRotation,
                AutoMovieGeometryVector3.subtract(point, origins.get(carrier)!),
              ),
            )
          : point;
        // Detects arithmetic overflow in posed vertex norm.
        if (Math.hypot(world.x, world.y, world.z) === Infinity)
          throw new Error("Nonfinite posed vertex.");
        positions.push(world.z, world.y, world.x);
      }
      for (let i = 0; i < mesh.indices.length; i += 3)
        indices.push(mesh.indices[i]!, mesh.indices[i + 2]!, mesh.indices[i + 1]!);
      modules.push({
        bone: part.id as AutoMovieHumanJointName,
        carrier,
        positions,
        indices,
      });
    }
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.polygonModules",
          "unsupported",
          ["pose"],
          "a rigid pose on the registered humanoid",
          error instanceof Error
            ? error.message
            : "Cannot place the polygon modules.",
        ),
      ],
    };
  }
  return { success: true, value: modules };
}
