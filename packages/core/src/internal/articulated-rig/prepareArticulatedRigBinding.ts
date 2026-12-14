import type { IAutoMovieArticulatedRig } from "@automovie/interface";

import type { IArticulatedRigBinding } from "./IArticulatedRigBinding";
import type { IPreparedArticulation } from "./IPreparedArticulation";
import { admitRigidTransform } from "./admitRigidTransform";
import { prepareArticulatedJoint } from "./prepareArticulatedJoint";

/**
 * Admit a rig's links and index their names once.
 *
 * Each link is admitted in sheet order, its name checked before its rest and
 * joint. The links are then ordered parents first, breadth first from the one
 * root with siblings in sheet order, and the index maps every name to that
 * place.
 *
 * @param rig The authored rig.
 * @returns The binding, independent of later changes to `rig`.
 * @throws {RangeError} For an empty rig, a repeated name, a malformed rest or
 *   joint, not exactly one root, a missing parent or a cycle, in that order.
 */
export function prepareArticulatedRigBinding<Bone extends string>(
  rig: IAutoMovieArticulatedRig<Bone>,
): IArticulatedRigBinding<Bone> {
  if (rig.bones.length === 0)
    throw new RangeError("An articulated rig needs bones");
  const nodes: IPreparedArticulation<Bone>[] = [];
  // Index admitted names as in Godot's Skeleton3D::find_bone
  // (7c97c297793ce4711679491d34693a5719a79ebe, scene/3d/skeleton_3d.cpp, MIT).
  const places: Map<Bone, number> = new Map();
  const roots: number[] = [];
  for (const raw of rig.bones) {
    const bone: Bone = raw.bone;
    if (places.has(bone))
      throw new RangeError("Articulated bone names must be unique");
    const index: number = nodes.length;
    const parent: Bone | null = raw.parent;
    nodes.push({
      bone,
      parent,
      rest: admitRigidTransform(raw.rest),
      joint: prepareArticulatedJoint(raw.joint, `${rig.id}/${bone}`),
    });
    places.set(bone, index);
    if (parent === null) roots.push(index);
  }
  if (roots.length !== 1)
    throw new RangeError("An articulated rig needs one root");
  const branches: number[][] = [];
  for (let index: number = 0; index < nodes.length; ++index) {
    const parent: Bone | null = nodes[index]!.parent;
    if (parent === null) continue;
    const at: number | undefined = places.get(parent);
    if (at === undefined)
      throw new RangeError(`Missing articulated parent ${parent}`);
    (branches[at] ??= []).push(index);
  }
  const sheet: number[] = [roots[0]!];
  const parents: number[] = [-1];
  const children: number[][] = [];
  for (let at: number = 0; at < sheet.length; ++at) {
    const below: number[] = [];
    for (const index of branches[sheet[at]!] ?? []) {
      below.push(sheet.length);
      sheet.push(index);
      parents.push(at);
    }
    children.push(below);
  }
  if (sheet.length !== nodes.length)
    throw new RangeError("An articulated rig must be connected and acyclic");
  const ordered: readonly IPreparedArticulation<Bone>[] = sheet.map(
    (index: number): IPreparedArticulation<Bone> => nodes[index]!,
  );
  // The index now names parent-first places.
  const bones: readonly Bone[] = ordered.map(
    (node: IPreparedArticulation<Bone>, at: number): Bone => {
      places.set(node.bone, at);
      return node.bone;
    },
  );
  return { ordered, bones, places, parents, children, sheet };
}
