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
import type { IGltfDrawn } from "./IGltfDrawn";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfInfluencePlan } from "./IGltfInfluencePlan";
import type { IGltfJoint } from "./IGltfJoint";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfRig } from "./IGltfRig";

/**
 * Write B^-1 M for each joint. B maps joint bind coordinates into the model
 * and M maps the mesh into that same frame. At rest the joint's world
 * transform P B cancels the inverse bind, leaving exactly P M before encoding.
 * The skinned node itself must stay at identity outside the placement.
 *
 * glTF names a joint once in a skin. A palette that names one twice binds the second
 * entry to a child node that stands still in it.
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
  drawn: IGltfDrawn[],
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
      if (helpers.has(helper.name)) continue;
      const joint: IGltfJoint | undefined = rig.roll(helper, source);
      if (!joint) return missing(helper.parent);
      helpers.set(helper.name, joint);
    }
  const values: Float32Array = new Float32Array(16 * count);
  const joints: number[] = new Array<number>(count);
  const taken: Set<number> = new Set();
  const product: Float64Array | null = matrix ? new Float64Array(16) : null;
  let changed: boolean = false;
  for (let i: number = 0; i < count; ++i) {
    const name: string = skin.joints[i]!;
    let inverse: number[];
    if ("binds" in skin) {
      const node: number | undefined = rig.parts.get(name);
      const bind: IAutoMovieTransform | undefined = skin.binds[i];
      if (node === undefined || !bind) return missing(name);
      joints[i] = node;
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
        asset.nodes.push({
          name: asset.name("node", `${rig.scope}${name}.stretch`),
        });
        asset.movable.set(joint.deform, ["scale"]);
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
      joints[i] = joint.deform ?? joint.index;
      inverse = joint.inverse;
    }
    const own: number = joints[i]!;
    if (taken.has(own)) {
      joints[i] = asset.nodes.length;
      (asset.nodes[own]!.children ??= []).push(joints[i]!);
      asset.nodes.push({
        name: asset.name("node", `${rig.scope}${name}.repeat`),
      });
    }
    taken.add(joints[i]!);
    let transform: ArrayLike<number>;
    if (matrix && product) {
      for (let col: number = 0; col < 4; ++col) {
        const c: number = col * 4;
        const m0: number = matrix[c]!;
        const m1: number = matrix[c + 1]!;
        const m2: number = matrix[c + 2]!;
        const m3: number = matrix[c + 3]!;
        for (let row: number = 0; row < 4; ++row)
          product[c + row] =
            inverse[row]! * m0 +
            inverse[4 + row]! * m1 +
            inverse[8 + row]! * m2 +
            inverse[12 + row]! * m3;
      }
      transform = product;
    } else {
      transform = inverse;
    }
    const base: number = 16 * i;
    for (let j: number = 0; j < 16; ++j) {
      const exact: number = transform[j]!;
      const value: number = Math.fround(exact);
      // Detect binary32 conversion overflow in the packed inverse bind matrix.
      if (Math.abs(value) === Infinity) return missing(name);
      values[base + j] = value;
      if (value !== exact) changed = true;
    }
  }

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
  drawn.push({ node: asset.nodes.length, geometry, skin: { joints, inverse: values } });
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
    studies.push({
      geometry,
      joints,
      inverse: values,
      source: skin,
      node: asset.nodes.length,
      evidence,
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
      evidence: [{ type: "unknown", metric: "position-m", reason: "glTF cannot even out the folds of a posed skin." }],
    });
  return index;

  function missing(id: string): IAutoMovieExportError {
    return exportError(
      "binding",
      JSON.stringify(source),
      id,
      "A unique joint with a representable bind",
      "A palette entry cannot be bound. The surface is written in its rest shape.",
      "Supply all joint frames and binds in palette order.",
    );
  }
}
