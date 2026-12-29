import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { optionalObject } from "../properties/optionalObject";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { admitVrmHumanoid } from "./admitVrmHumanoid";
import { vrmHumanoidBones } from "./vrmHumanoidBones";

/**
 * Reads the humanoid that a VRM model declares.
 *
 * @returns Its bones, or `null` for a file without VRM metadata.
 */
export function readVrmHumanoid(
  {
    document,
    nodes,
    parentByIndex,
  }: Pick<IGltfStructure, "document" | "nodes" | "parentByIndex">,
  findings: IAutoMovieGltfInspection.IFinding[],
): IHumanoidSlot[] | null {
  const { VRM, VRMC_vrm }: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  if (VRM === undefined && VRMC_vrm === undefined) return null;
  const isVrm1: boolean = VRMC_vrm !== undefined;
  return admitVrmHumanoid(
    vrmHumanoidBones(document, nodes, findings),
    parentByIndex,
    `extensions.${isVrm1 ? "VRMC_vrm" : "VRM"}.humanoid`,
    findings,
    isVrm1 ? "1.0" : "0.x",
  );
}
