import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOutcome,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfInfluencePlan } from "./IGltfInfluencePlan";
import type { IGltfJoint } from "./IGltfJoint";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfRig } from "./IGltfRig";
import { prepareGltfWeightDifferences } from "./prepareGltfWeightDifferences";

/**
 * Write B^-1 M for each joint. B maps joint bind coordinates into the model
 * and M maps the mesh into that same frame. At rest the joint's world
 * transform P B cancels the inverse bind, leaving exactly P M before encoding.
 * The skinned node itself must stay at identity outside the placement.
 */
export function bindGltfSkin(
  asset: IGltfAsset,
  rig: IGltfRig,
  root: number,
  skin: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin,
  matrix: number[] | undefined,
  source: readonly string[],
  file: string,
  geometry: IGltfGeometry,
  outcomes: IAutoMovieExportOutcome[],
  studies: IGltfReduction[],
  requireSpatial: boolean,
  posed: boolean,
): number | IAutoMovieExportError {
  const buffer: IGltfAsset["buffer"] = asset.buffer;
  const offset: number = Math.ceil(buffer.length / 4) * 4;
  const count: number = skin.joints.length;
  if (count > (buffer.limit - offset) / 64)
    return exportError("capacity", JSON.stringify(source), count, "Space for all inverse binds",
      "The skin exceeds the output budget.", "Provide sufficient capacity or narrow the selection.");
  const helpers: Map<string, IGltfJoint> = new Map();
  if ("rollHelpers" in skin)
    for (const helper of skin.rollHelpers ?? []) {
      if (helpers.has(helper.name)) return missing(helper.name);
      const joint: IGltfJoint | undefined = rig.roll(helper, source);
      if (!joint) return missing(helper.parent);
      helpers.set(helper.name, joint);
    }
  const values: Float32Array = new Float32Array(16 * count);
  const joints: number[] = [];
  let changed: boolean = false;
  for (let i: number = 0; i < count; ++i) {
    const name: string = skin.joints[i]!;
    let inverse: number[];
    if ("binds" in skin) {
      const node: number | undefined = rig.parts.get(name);
      const bind: IAutoMovieTransform | undefined = skin.binds[i];
      if (node === undefined || !bind) return missing(name);
      joints.push(node);
      const frame: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
        { position: bind.translation, rotation: bind.rotation },
      );
      inverse =
        AutoMovieGeometryMatrix4.compose(frame.position, frame.rotation, { x: 1, y: 1, z: 1 });
      // Inverse of T R S is S^-1 R^-1 T^-1. Scale rows, including translation.
      for (let col: number = 0; col < 16; col += 4) {
        inverse[col] = inverse[col]! / bind.scale.x;
        inverse[col + 1] = inverse[col + 1]! / bind.scale.y;
        inverse[col + 2] = inverse[col + 2]! / bind.scale.z;
      }
    } else {
      const joint: IGltfJoint | undefined = helpers.get(name) ??
        rig.bones.get(name);
      if (!joint) return missing(name);
      if (!joint.inverse) {
        const frame: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
          joint.bind,
        );
        joint.inverse =
          AutoMovieGeometryMatrix4.compose(frame.position, frame.rotation, { x: 1, y: 1, z: 1 });
      }
      // Stretch applies only to this palette entry. Rigid descendants follow
      // the original joint node and cannot inherit the deforming scale.
      if (joint.stretch && joint.deform === undefined) {
        joint.deform = asset.nodes.length;
        (asset.nodes[joint.index]!.children ??= []).push(joint.deform);
        asset.nodes.push({ name: `p${joint.deform}` });
        outcomes.push({
          source: [...source.slice(0, -2), "stretch", name],
          feature: "hierarchy",
          status: "preserved",
          destination: { file, pointer: `/nodes/${joint.deform}` },
          evidence: [
            {
              type: "unknown",
              metric: null,
              reason: "Independent local-scale channel.",
            },
          ],
        });
      }
      joints.push(joint.deform ?? joint.index);
      inverse = joint.inverse;
    }
    const transform: number[] = matrix
      ? AutoMovieGeometryMatrix4.multiply(inverse, matrix)
      : inverse;
    values.set(transform, 16 * i);
    for (let j: number = 0; j < 16; ++j) {
      const value: number = values[16 * i + j]!;
      if (!Number.isFinite(value)) return missing(name);
      if (value !== transform[j]) changed = true;
    }
  }
  if (new Set(joints).size !== count) return missing("duplicate");
  const accessor: number = buffer.accessors.length;
  buffer.accessors.push({
    bufferView: buffer.views.length,
    componentType: 5126,
    type: "MAT4",
    count,
  });
  buffer.views.push({
    buffer: 0,
    byteOffset: offset,
    byteLength: values.byteLength,
  });
  buffer.streams.push({ offset, values, component: 5126 });
  buffer.length = offset + values.byteLength;
  const index: number = asset.skins.length;
  asset.skins.push({ skeleton: root, joints, inverseBindMatrices: accessor });
  const destination: IAutoMovieExportOutcome.IDestination = {
    file,
    pointer: `/skins/${index}`,
  };
  const weights: IGltfInfluencePlan = geometry.influences!;
  const evidence: IAutoMovieExportObservation[] = [
    weights.coefficient,
    weights.discarded,
  ];
  const outcome: IAutoMovieExportOutcome = {
    source,
    destination,
    feature: "influences",
    status: weights.coefficient.maximum ? "approximated" : "preserved",
    evidence,
  };
  if (
    posed &&
    (weights.discarded.maximum > 0 ||
    (requireSpatial &&
    weights.coefficient.maximum > 0))
  ) {
    const differences: Float64Array = weights.differences ??=
      prepareGltfWeightDifferences(skin, weights);
    studies.push({
      geometry,
      joints,
      inverse: values,
      source: skin,
      node: asset.nodes.length,
      evidence,
      differences,
    });
  } else if (requireSpatial && weights.coefficient.maximum === 0)
    evidence.push({ type: "measured", metric: "position-m", maximum: 0, bound: 0, witness: ["unchanged-weights"] });
  outcomes.push(
    {
      source,
      destination,
      feature: "skin",
      status: changed ? "approximated" : "preserved",
      evidence: [
        {
          type: "unknown",
          metric: "position-m",
          reason: "No posed spatial bound from bind precision alone.",
        },
      ],
    },
    !posed && weights.coefficient.maximum > 0
      ? {
          ...outcome,
          evidence: [
            ...evidence,
            {
              type: "unknown",
              metric: "position-m",
              reason: "At bind the joint transforms cancel. A posed surface is required to measure the displacement.",
            },
          ],
        }
      : outcome,
  );
  if (skin.method === "dual-quaternion")
    outcomes.push({
      source, destination, feature: "dual-quaternion", status: "approximated",
      evidence: [{ type: "unknown", metric: "position-m", reason: "Linear blending replaces rigid dual quaternions." }],
    });
  if ("strain" in skin && skin.strain)
    outcomes.push({
      source, destination: null, feature: "strain", status: "unsupported",
      evidence: [{ type: "unknown", metric: "position-m", reason: "No post-skin strain projection in glTF." }],
    });
  if ("correctives" in skin && skin.correctives)
    outcomes.push({
      source, destination: null, feature: "correctives", status: "unsupported",
      evidence: [{ type: "unknown", metric: "position-m", reason: "No pose-driven network in glTF." }],
    });
  return index;

  function missing(id: string): IAutoMovieExportError {
    return exportError(
      "binding",
      JSON.stringify(source),
      id,
      "A unique joint with a representable bind",
      "A palette entry cannot be bound.",
      "Supply all joint frames and binds in palette order.",
    );
  }
}
