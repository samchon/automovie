import type { IHumanSkinNode } from "../../internal/profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../internal/profile-loft/IHumanSkinSketch";
import { buildHumanSurface } from "../../internal/profile-loft/buildHumanSurface";
import type { sealHumanMeshLips } from "../../internal/profile-loft/face/sealHumanMeshLips";
import { meshHumanSurface } from "../../internal/profile-loft/meshHumanSurface";
import { smoothSkinNormals } from "../../internal/skin-rig/smoothSkinNormals";

/** Keep separate sheets on a pair and smooth across owners only after sealing. */
export function meshHumanShape(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  mouth: Parameters<typeof sealHumanMeshLips>[0],
  finish?: typeof sealHumanMeshLips,
) {
  const mesh = typeof assembly !== "string" && assembly.type === "pair"
    ? meshHumanSurface : buildHumanSurface;
  if (!finish) return mesh(assembly, sketches);
  const surface = mesh(assembly, sketches, "deferNormals");
  finish(mouth, surface.positions);
  return { ...surface, normals: smoothSkinNormals(surface.positions, surface.indices) };
}
