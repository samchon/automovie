import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";
import { requiredArray } from "../properties/requiredArray";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { readVrmHumanBones } from "./readVrmHumanBones";
import { vrm0Bone } from "./vrm0Bone";

/**
 * Reads versioned VRM humanoid slots with thumb migration.
 *
 * `VRMC_vrm` takes precedence and sorts keys by code unit. VRM 0.x keeps array
 * order and the first entry of each bone, and leaves out a bone its exporter marked
 * absent with node -1. An unknown bone or an invalid index is left out with a
 * finding. Absent metadata yields an empty list. `admitVrmHumanoid` checks the
 * result as a whole.
 */
export function vrmHumanoidBones(
  document: Record<string, unknown>,
  nodes: unknown[],
  findings: IAutoMovieGltfInspection.IFinding[],
): IHumanoidSlot[] {
  const { VRM, VRMC_vrm }: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  if (VRMC_vrm !== undefined)
    return readVrmHumanBones(
      object(VRMC_vrm, "extensions.VRMC_vrm"),
      "VRMC_vrm",
      nodes.length,
      findings,
    );
  if (VRM === undefined) return [];
  const path: string = "extensions.VRM.humanoid";
  const used: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  return takePart(
    findings,
    (): unknown[] =>
      requiredArray(
        object(object(VRM, "extensions.VRM").humanoid, path).humanBones,
        `${path}.humanBones`,
      ),
    [],
    "No bone was read.",
  ).flatMap((value: unknown, index: number): IHumanoidSlot[] =>
    takePart(
      findings,
      (): IHumanoidSlot[] => {
        const place: string = `${path}.humanBones[${index}]`;
        const entry: Record<string, unknown> = object(value, place);
        const bone: AutoMovieHumanoidBone | undefined = vrm0Bone(entry.bone);
        if (bone === undefined)
          throw new ImportFault(
            `${place}.bone`,
            `VRM defines no bone ${JSON.stringify(entry.bone)}.`,
          );
        if (entry.node === -1) return [];
        integerIndex(entry.node, nodes.length, `${place}.node`, true);
        if (used.has(bone))
          throw new ImportFault(place, `An earlier entry already gives "${bone}".`);
        used.add(bone);
        return [{ bone, node: entry.node as number }];
      },
      [],
      "The bone was left out.",
    ),
  );
}
