import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieModel,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRollHelper,
  IAutoMovieTransform,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfJoint } from "./IGltfJoint";
import type { IGltfJointSource } from "./IGltfJointSource";
import type { IGltfRig } from "./IGltfRig";

/** Lower a placement's rigid joint frames. Skeletal rest scale is ignored by FK. */
export function prepareGltfRig(
  asset: IGltfAsset,
  model: IAutoMovieModel,
  root: number,
  path: readonly string[],
  file: string,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
): IGltfRig {
  const rig: IGltfRig = { bones: new Map(), parts: new Map(), roll };
  const skeleton: IAutoMovieModel["skeleton"] = model.skeleton;
  if (!skeleton) return rig;
  const entries: Map<string, IGltfJointSource> = new Map();
  let roots: number = 0;
  for (const bone of skeleton.bones) {
    if (entries.has(bone.bone)) return invalid(bone.bone);
    if (bone.parent === null) ++roots;
    entries.set(bone.bone, bone);
  }
  if (roots !== 1) return invalid(skeleton.id);
  for (const helper of skeleton.helpers ?? []) {
    if (entries.has(helper.bone)) return invalid(helper.bone);
    entries.set(helper.bone, { ...helper, stretch: true });
    if (helper.follow || helper.segmentTwist || helper.closure)
      driver([...path, "joint", helper.bone]);
  }
  if (skeleton.drivers?.length) driver([...path, "drivers"]);
  if (skeleton.floors?.length) driver([...path, "floors"]);
  // Walk unresolved ancestry only once. Bound the explicit stack by the
  // number of entries, including a child-first cycle in a malformed source.
  const stack: string[] = [];
  for (const name of entries.keys()) {
    let id: string | null = name;
    while (id !== null && !rig.bones.has(id)) {
      const entry: IGltfJointSource | undefined = entries.get(id);
      if (!entry || stack.length >= entries.size) return invalid(id);
      stack.push(id);
      id = entry.parent;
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

  function invalid(name: string): IGltfRig {
    errors.push(
      exportError(
        "binding",
        JSON.stringify(path),
        name,
        "A uniquely rooted acyclic skeleton",
        "A joint is missing, duplicated or cyclic.",
        "Resolve the complete rig.",
      ),
    );
    return rig;
  }

  function roll(
    helper: IAutoMovieSkinRollHelper,
    owner: readonly string[],
  ): IGltfJoint | undefined {
    if (rig.bones.has(helper.name)) return undefined;
    const parent: IGltfJoint | undefined = rig.bones.get(helper.parent);
    driver([...owner, "joint", helper.name]);
    return parent && append(helper.name, helper.rest, parent, owner, false);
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
    const index: number = asset.nodes.length;
    const { translation: t, rotation: q } = rest;
    const frame: IAutoMovieRigidTransform = { position: t, rotation: q };
    const bind: IAutoMovieRigidTransform = parent
      ? AutoMovieGeometryRigidTransform.prepareCompose(parent.bind)(frame)
      : frame;
    (asset.nodes[parent?.index ?? root]!.children ??= []).push(index);
    asset.nodes.push({
      name: `p${index}`,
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
      ],
    });
    return { index, bind, stretch };
  }
}
