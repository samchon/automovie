import type { AutoMovieExternalModelIngestProfile } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "./IGltfStructure";
import { object } from "./properties/object";
import { optionalObject } from "./properties/optionalObject";

/**
 * Names what a file lacks for the use that a profile stands for.
 *
 * @param hips Whether a joint name claimed the hips, for `gltf-humanoid-v1`. The
 *   reader of a VRM humanoid tells its missing bones itself.
 */
export function findProfileLacks(
  profile: AutoMovieExternalModelIngestProfile,
  { format, document, nodes, meshes, skins, animations }: IGltfStructure,
  hips: boolean,
): IAutoMovieGltfInspection.IFinding[] {
  const lacks: IAutoMovieGltfInspection.IFinding[] = [];
  function lack(path: string, what: string): void {
    lacks.push({ path, reason: `Profile "${profile}" needs ${what}.` });
  }
  if (profile === "gltf-motion-v1") {
    if (animations.length === 0) lack("animations", "an animation");
    return lacks;
  }
  if (meshes.length === 0) lack("meshes", "a mesh to show");
  if (profile === "gltf-static-v1") return lacks;
  if (skins.length === 0) lack("skins", "a skin");
  else if (
    nodes.every(
      (value: unknown, index: number): boolean =>
        object(value, `nodes[${index}]`).skin === undefined,
    )
  )
    lack("nodes", "a node that binds a mesh to a skin");
  if (profile === "gltf-humanoid-v1") {
    if (!hips) lack("nodes", "a skin joint whose name stands for the hips");
    return lacks;
  }
  if (format === "gltf") lack("container", "a GLB container");
  const { VRM, VRMC_vrm }: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  if (VRM === undefined && VRMC_vrm === undefined)
    lack("extensions", "the metadata of VRM or VRMC_vrm");
  return lacks;
}
