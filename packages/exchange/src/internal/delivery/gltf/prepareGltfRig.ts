import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieSkinRollHelper,
  IAutoMovieTransform,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import { GLTF_JOINT_FIELDS } from "./GLTF_JOINT_FIELDS";
import { GLTF_SKELETON_FIELDS } from "./GLTF_SKELETON_FIELDS";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfJoint } from "./IGltfJoint";
import type { IGltfJointSource } from "./IGltfJointSource";
import type { IGltfRig } from "./IGltfRig";
import { levelGltfTransform } from "./levelGltfTransform";

/**
 * Lower a placement's rigid joint frames. Skeletal rest scale is ignored by FK.
 *
 * Every joint without a parent hangs from the placement's node, which is the common
 * root that glTF 2.0, section 3.7.3 "Skins", asks for.
 *
 * @param skeleton Its joints form a tree, as `settleGltfSkeleton` leaves them.
 */
export function prepareGltfRig(
  asset: IGltfAsset,
  skeleton: IAutoMovieSkeleton | null,
  root: number,
  path: readonly string[],
  file: string,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  scope: string,
): IGltfRig {
  const rig: IGltfRig = { scope, bones: new Map(), parts: new Map(), roll };
  if (!skeleton) return rig;
  const entries: Map<string, IGltfJointSource> = new Map();
  for (const bone of skeleton.bones) {
    entries.set(bone.bone, bone);
    drivers(bone, GLTF_JOINT_FIELDS, [...path, "joint", bone.bone]);
  }
  if (entries.size === 0)
    errors.push(exportError("binding", JSON.stringify(path), skeleton.id, "One or more joints",
      "The skeleton has no joint. The model is written without it.", "Resolve the complete rig."));
  for (const helper of skeleton.helpers ?? []) {
    entries.set(helper.bone, { ...helper, stretch: true });
    drivers(helper, GLTF_JOINT_FIELDS, [...path, "joint", helper.bone]);
  }
  drivers(skeleton, GLTF_SKELETON_FIELDS, path);
  // Walk unresolved ancestry only once.
  const stack: string[] = [];
  for (const name of entries.keys()) {
    let id: string | null = name;
    while (id !== null && !rig.bones.has(id)) {
      stack.push(id);
      id = entries.get(id)!.parent;
    }
    let parent: IGltfJoint | undefined = id === null
      ? undefined
      : rig.bones.get(id);
    while (stack.length) {
      const key: string = stack.pop()!;
      const entry: IGltfJointSource = entries.get(key)!;
      parent = append(key, entry.rest, parent, path, entry.stretch === true);
      rig.bones.set(key, parent);
    }
  }
  return rig;


  /**
   * @todo Waits for the engine to pose roll helpers as helpers of the skeleton, not
   *   of `IAutoMovieMeshSkin.rollHelpers`; then the tables above report them, and
   *   this function, `IGltfRig.roll` and its use in `bindGltfSkin` go.
   */
  function roll(
    helper: IAutoMovieSkinRollHelper,
    owner: readonly string[],
  ): IGltfJoint | undefined {
    if (rig.bones.has(helper.name)) return undefined;
    const parent: IGltfJoint | undefined = rig.bones.get(helper.parent);
    driver([...owner, "joint", helper.name]);
    if (parent === undefined) return undefined;
    return append(helper.name, helper.rest, parent, owner, false);
  }

  /** Reports every field of a record that has to run at play time. */
  function drivers<T extends object>(
    record: T,
    fields: { readonly [K in keyof T]-?: string },
    source: readonly string[],
  ): void {
    for (const field of Object.keys(fields) as (keyof T & string)[]) {
      const value: unknown = record[field];
      if (
        fields[field] === "driver" &&
        value !== undefined &&
        value !== null &&
        !(Array.isArray(value) && value.length === 0)
      )
        driver([...source, field]);
    }
  }

  function driver(source: string[]): void {
    outcomes.push({
      source,
      feature: "driver",
      status: "unsupported",
      destination: null,
      evidence: [
        {
          type: "unknown",
          metric: null,
          reason: "glTF joint edits cannot replay the procedural driver.",
        },
      ],
    });
  }

  function append(
    name: string,
    rest: IAutoMovieTransform,
    parent: IGltfJoint | undefined,
    owner: readonly string[],
    stretch: boolean,
  ): IGltfJoint {
    // A roll helper of a skin can still have a rotation without a direction.
    const levelled: NonNullable<ReturnType<typeof levelGltfTransform>> =
      levelGltfTransform(rest) ?? {
        transform: { ...rest, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        notes: [],
      };
    const index: number = asset.nodes.length;
    const { translation: t, rotation: q } = levelled.transform;
    const frame: IAutoMovieRigidTransform = { position: t, rotation: q };
    const bind: IAutoMovieRigidTransform = parent
      ? AutoMovieGeometryRigidTransform.prepareCompose(parent.bind)(frame)
      : frame;
    (asset.nodes[parent?.index ?? root]!.children ??= []).push(index);
    asset.movable.set(index, ["translation", "rotation"]);
    asset.nodes.push({
      name: asset.name("node", scope + name),
      translation: [t.x, t.y, t.z],
      rotation: [q.x, q.y, q.z, q.w],
    });
    outcomes.push({
      source: [...owner, "joint", name],
      feature: "hierarchy",
      status: "preserved",
      destination: { file, pointer: `/nodes/${index}` },
      evidence: [
        {
          type: "unknown",
          metric: null,
          reason: "Recipient joint behavior needs verification.",
        },
        ...levelled.notes,
      ],
    });
    return { index, bind, stretch };
  }
}
