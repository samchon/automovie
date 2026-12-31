import type { IHumanSkinNode } from "../../internal/profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../internal/profile-loft/IHumanSkinSketch";
import { buildHumanSurface } from "../../internal/profile-loft/buildHumanSurface";
import type { sealHumanMeshLips } from "../../internal/profile-loft/face/sealHumanMeshLips";
import { inspectHumanSeal } from "../../internal/profile-loft/inspectHumanSeal";
import { meshHumanSurface } from "../../internal/profile-loft/meshHumanSurface";
import { HUMAN_SKIN_ACCURACY } from "../../internal/skin-rig/HUMAN_SKIN_ACCURACY";
import { smoothSkinNormals } from "../../internal/skin-rig/smoothSkinNormals";

/** A pair of ears or wings stays separate even after its own joins and cuts. */
function pairedMaterial(node: IHumanSkinNode): boolean {
  if (typeof node === "string") return false;
  if (node.type === "pair") return true;
  if (node.type === "difference") return pairedMaterial(node.children[0]!);
  return node.children.every(pairedMaterial);
}

/** Keep separate sheets on a pair and smooth across owners only after sealing. */
export function meshHumanShape(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  mouth: Parameters<typeof sealHumanMeshLips>[0],
  finish?: typeof sealHumanMeshLips,
  accuracy: number = HUMAN_SKIN_ACCURACY,
) {
  const separate = pairedMaterial(assembly);
  if (!finish) return separate
    ? meshHumanSurface(assembly, sketches, undefined, "all", accuracy)
    : buildHumanSurface(assembly, sketches, undefined, accuracy);
  let clearance: inspectHumanSeal.Measure | undefined;
  const surface = separate ? meshHumanSurface(assembly, sketches, "deferNormals", "all", accuracy)
    : buildHumanSurface(assembly, sketches, "deferNormals", accuracy, undefined, (inspect) => { clearance = inspect; });
  const notes = [...surface.notes];
  let stage = "seal";
  try {
    finish(mouth, surface.positions, surface.pairedLipMargins ? surface : undefined);
    stage = "sealedClearance";
    if (surface.pairedLipMargins || surface.parts.includes("lipSlit"))
      notes.push(...inspectHumanSeal(surface, clearance));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    throw new RangeError(`Surface ${stage}: ${error.message}`, { cause: { error, notes } });
  }
  return { ...surface, notes, normals: smoothSkinNormals(surface.positions, surface.indices) };
}
