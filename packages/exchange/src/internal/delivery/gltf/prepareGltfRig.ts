import {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOutcome,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import { GLTF_RIG_FIELDS } from "./GLTF_RIG_FIELDS";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfJoint } from "./IGltfJoint";
import type { IGltfRig } from "./IGltfRig";
import { levelGltfTransform } from "./levelGltfTransform";

/**
 * Write one node for each link of a placed rig, where the link stands while nothing is asked of
 * it.
 *
 * The root link hangs from the placement's node, which is the common root that glTF 2.0,
 * section 3.7.3 "Skins", asks for.
 *
 * @param skin Its links form a tree, as `settleGltfRig` leaves them.
 */
export function prepareGltfRig(
  asset: IGltfAsset,
  skin: IAutoMovieSkinRig | null,
  root: number,
  path: readonly string[],
  file: string,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  scope: string,
): IGltfRig {
  const links: Map<string, IGltfJoint> = new Map();
  if (!skin) return { scope, links, parts: new Map() };
  const { linkBones, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
  const notes: Map<string, readonly IAutoMovieExportObservation[]> = new Map();
  if (skin.rig.links.length === 0)
    errors.push(exportError("binding", JSON.stringify(path), skin.rig.id, "One or more links",
      "The rig has no link. The model is written without it.", "Resolve the complete rig."));
  else {
    const carried: ReadonlySet<string> = new Set(
      skin.rig.joints?.map(({ child }) => child),
    );
    const first: string = skin.rig.links.find(({ id }) => !carried.has(id))!.id;
    const { rig, rest } = prepareRigPoser({
      ...skin,
      root: level(skin.root, first),
      rig: {
        ...skin.rig,
        joints: (skin.rig.joints ?? []).map((joint) => ({
          ...joint,
          frame: level(joint.frame, joint.child),
        })),
      },
    });
    for (
      const { bone, parent, worldPosition, worldRotation } of
      linkBones(rig, rest.frames)
    )
      append(bone, parent, { position: worldPosition, rotation: worldRotation });
  }
  for (const [field, value] of Object.entries({ ...skin.rig, ...skin })) {
    if (GLTF_RIG_FIELDS[field as keyof typeof GLTF_RIG_FIELDS] !== "driver")
      continue;
    if (!Array.isArray(value) || value.length === 0) continue;
    outcomes.push({
      source: [...path, "rig", field],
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
  return { scope, links, parts: new Map() };

  function level(
    frame: IAutoMovieRigidTransform,
    link: string,
  ): IAutoMovieRigidTransform {
    const { position, rotation } = frame;
    const even: ReturnType<typeof levelGltfTransform> = levelGltfTransform({
      translation: position,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    });
    if (even === null) return frame;
    notes.set(link, even.notes);
    return { position, rotation: even.transform.rotation };
  }

  function append(
    name: string,
    parent: string | null | undefined,
    bind: IAutoMovieRigidTransform,
  ): void {
    const above: IGltfJoint | undefined = parent
      ? links.get(parent)
      : undefined;
    const index: number = asset.nodes.length;
    const { position: t, rotation: q }: IAutoMovieRigidTransform = above
      ? AutoMovieGeometryRigidTransform.prepareCompose(
          AutoMovieGeometryRigidTransform.inverse(above.bind),
        )(bind)
      : bind;
    (asset.nodes[above?.index ?? root]!.children ??= []).push(index);
    asset.movable.set(index, ["translation", "rotation"]);
    asset.nodes.push({
      name: asset.name("node", scope + name),
      translation: [t.x, t.y, t.z],
      rotation: [q.x, q.y, q.z, q.w],
    });
    outcomes.push({
      source: [...path, "joint", name],
      feature: "hierarchy",
      status: "preserved",
      destination: { file, pointer: `/nodes/${index}` },
      evidence: [
        {
          type: "unknown",
          metric: null,
          reason: "Recipient joint behavior needs verification.",
        },
        ...(notes.get(name) ?? []),
      ],
    });
    links.set(name, { index, bind });
  }
}
