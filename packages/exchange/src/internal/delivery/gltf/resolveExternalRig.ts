import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IAutoMovieJointMapping } from "../../../motion/IAutoMovieJointMapping";
import { splitNodeMatrix } from "../../gltf/scene/splitNodeMatrix";
import { bindJointNames } from "../../joint-names/bindJointNames";
import type { IResolvedExternalRig } from "./IResolvedExternalRig";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Resolve glTF joint nodes to target rig links and rest-pose world matrices.
 *
 * When `model.rig` is present, joints bind only through explicit caller
 * mappings (`jointMapping`) and format-declared mappings (`mappings`), never by
 * node name. Any skin joint node left unmapped is reported in `findings`.
 */
export function resolveExternalRig(
  model: IAutoMovieModel,
  nodes: readonly IAutoMovieGltfInspection.INode[],
  skins: readonly IAutoMovieGltfInspection.ISkin[],
  mappings: readonly IAutoMovieGltfInspection.IMapping[],
  parentByIndex: readonly (number | undefined)[],
  worldMatrices: ReadonlyMap<number, number[]>,
  findings: IAutoMovieGltfInspection.IFinding[],
  jointMapping?: IAutoMovieJointMapping,
): IResolvedExternalRig {
  const nodeToLink: Map<number, string> = new Map();
  const rigWorldMatrices: Map<string, number[]> = new Map();
  const skinRestMatrices: Map<string, number[]> = new Map();

  if (model.rig) {
    const linkIds: string[] = model.rig.rig.links.map(
      ({ id }: IAutoMovieRigLink): string => id,
    );
    const linkSet: ReadonlySet<string> = new Set(linkIds);
    if (jointMapping !== undefined) {
      const bound: IAutoMovieJointMapping.IBinding = bindJointNames(
        nodes,
        jointMapping,
      );
      const nodeIndexById: Map<string, number> = new Map(
        nodes.map(
          (node: IAutoMovieGltfInspection.INode): [string, number] => [
            node.id,
            node.index,
          ],
        ),
      );
      for (const { node, joint } of bound.pairs) {
        if (!linkSet.has(joint)) {
          findings.push({
            path: "jointMapping",
            reason: `Mapped joint "${joint}" for node "${node}" is not in the target rig and was ignored.`,
          });
          continue;
        }
        const index: number | undefined = nodeIndexById.get(node);
        if (index !== undefined && !nodeToLink.has(index))
          nodeToLink.set(index, joint);
      }
      for (const { from, to } of bound.missing)
        findings.push({
          path: "jointMapping",
          reason: `Mapping "${jointMapping.name}" entry "${from}" -> "${to}" matched no node.`,
        });
      for (const { from, to, nodes: matched } of bound.ambiguous)
        findings.push({
          path: "jointMapping",
          reason: `Mapping "${jointMapping.name}" entry "${from}" -> "${to}" matched multiple nodes (${matched.join(", ")}) and was left unmapped.`,
        });
      for (const { from, to } of bound.repeated)
        findings.push({
          path: "jointMapping",
          reason: `Mapping "${jointMapping.name}" entry "${from}" -> "${to}" repeated an earlier node or joint and was ignored.`,
        });
    }
    // Format-declared mappings (e.g., VRM humanoid or skeleton vocabulary).
    for (const mapping of mappings)
      for (const { joint, node } of mapping.entries)
        if (linkSet.has(joint) && !nodeToLink.has(node))
          nodeToLink.set(node, joint);
    // Report every skin joint node that neither caller nor format mapped.
    for (let skinIndex: number = 0; skinIndex < skins.length; ++skinIndex) {
      const skin: IAutoMovieGltfInspection.ISkin = skins[skinIndex]!;
      for (let slot: number = 0; slot < skin.joints.length; ++slot) {
        const nodeIndex: number = skin.joints[slot]!;
        if (nodeToLink.has(nodeIndex)) continue;
        const node: IAutoMovieGltfInspection.INode | undefined =
          nodes[nodeIndex];
        const label: string = node?.name ?? node?.id ?? `node_${nodeIndex}`;
        findings.push({
          path: `skins[${skinIndex}].joints[${slot}]`,
          reason: `Joint node ${nodeIndex} (${label}) has no declared or caller mapping to the target rig and was left unmapped.`,
        });
      }
    }
    const { linkBones, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
    const { rig, rest } = prepareRigPoser(model.rig);
    for (const { bone, worldPosition, worldRotation } of linkBones(
      rig,
      rest.frames,
    )) {
      rigWorldMatrices.set(
        bone,
        AutoMovieGeometryMatrix4.compose(worldPosition, worldRotation, {
          x: 1,
          y: 1,
          z: 1,
        }),
      );
    }
    return {
      externalRig: null,
      nodeToLink,
      rigWorldMatrices,
      skinRestMatrices: rigWorldMatrices,
    };
  }

  // No authored model.rig: build one from the glTF skins if present.
  const jointNodes: Set<number> = new Set();
  for (const skin of skins)
    for (const joint of skin.joints) {
      let current: number | undefined = joint;
      while (current !== undefined && !jointNodes.has(current)) {
        jointNodes.add(current);
        current = parentByIndex[current];
      }
    }
  if (jointNodes.size === 0)
    return {
      externalRig: null,
      nodeToLink,
      rigWorldMatrices,
      skinRestMatrices,
    };

  const ordered: number[] = [];
  const visited: Set<number> = new Set();
  function visit(index: number): void {
    if (visited.has(index) || !jointNodes.has(index)) return;
    visited.add(index);
    const parent: number | undefined = parentByIndex[index];
    if (parent !== undefined && jointNodes.has(parent)) visit(parent);
    ordered.push(index);
  }
  for (const index of jointNodes) visit(index);

  const identity: number[] = AutoMovieGeometryMatrix4.identity();
  const usedNames: Set<string> = new Set();
  const rigidWorld: Map<number, IAutoMovieRigidTransform> = new Map();
  for (const index of ordered) {
    const node: IAutoMovieGltfInspection.INode = nodes[index]!;
    let id: string =
      node.name !== null && node.name.length > 0 && !usedNames.has(node.name)
        ? node.name
        : node.id;
    while (usedNames.has(id)) id = `${id}_${index}`;
    usedNames.add(id);
    nodeToLink.set(index, id);

    const mat: number[] = worldMatrices.get(index) ?? identity;
    const { transform } = splitNodeMatrix(mat);
    const rigid: IAutoMovieRigidTransform = {
      position: transform.translation,
      rotation: transform.rotation,
    };
    rigidWorld.set(index, rigid);
    rigWorldMatrices.set(
      id,
      AutoMovieGeometryMatrix4.compose(rigid.position, rigid.rotation, {
        x: 1,
        y: 1,
        z: 1,
      }),
    );
    // Preserve full world scale (e.g. armature unit scale) for skinned rest-pose baking.
    skinRestMatrices.set(id, mat);
  }

  const roots: number[] = ordered.filter(
    (index: number): boolean =>
      parentByIndex[index] === undefined ||
      !jointNodes.has(parentByIndex[index]!),
  );
  const links: IAutoMovieRigLink[] = [];
  const joints: IAutoMovieRigJoint[] = [];
  let rootTransform: IAutoMovieRigidTransform = STILL;

  if (roots.length === 1) {
    const rootIndex: number = roots[0]!;
    rootTransform = rigidWorld.get(rootIndex)!;
    for (const index of ordered) {
      const id: string = nodeToLink.get(index)!;
      links.push({ id, mass: null, solids: [] });
      if (index === rootIndex) continue;
      const parentIndex: number = parentByIndex[index]!;
      const parentId: string = nodeToLink.get(parentIndex)!;
      const frame: IAutoMovieRigidTransform =
        AutoMovieGeometryRigidTransform.prepareRelative(
          rigidWorld.get(parentIndex)!,
        )(rigidWorld.get(index)!);
      joints.push({
        id,
        parent: parentId,
        child: id,
        frame,
        motion: { type: "axes", axes: [] },
      });
    }
  } else {
    const syntheticRoot: string = "__ext_root";
    links.push({ id: syntheticRoot, mass: null, solids: [] });
    for (const index of ordered) {
      const id: string = nodeToLink.get(index)!;
      links.push({ id, mass: null, solids: [] });
      const parentIndex: number | undefined = parentByIndex[index];
      const hasParent: boolean =
        parentIndex !== undefined && jointNodes.has(parentIndex);
      const parentId: string = hasParent
        ? nodeToLink.get(parentIndex!)!
        : syntheticRoot;
      const frame: IAutoMovieRigidTransform = hasParent
        ? AutoMovieGeometryRigidTransform.prepareRelative(
            rigidWorld.get(parentIndex!)!,
          )(rigidWorld.get(index)!)
        : rigidWorld.get(index)!;
      joints.push({
        id,
        parent: parentId,
        child: id,
        frame,
        motion: { type: "axes", axes: [] },
      });
    }
  }

  const externalRig: IAutoMovieSkinRig = {
    root: rootTransform,
    rig: {
      type: "rig",
      id: `${model.id}:external`,
      links,
      joints,
    },
  };
  return { externalRig, nodeToLink, rigWorldMatrices, skinRestMatrices };
}
