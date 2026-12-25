import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import type { IHumanoidSlot } from "../rig/IHumanoidSlot";
import { readVrmHumanoid } from "../rig/readVrmHumanoid";
import { readSkeletonMappings } from "./readSkeletonMappings";

/**
 * Reads every map from joint names to nodes that the file declares.
 *
 * Node names are never read as a map.
 */
export function readJointMappings(
  structure: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieGltfInspection.IMapping[] {
  const mappings: IAutoMovieGltfInspection.IMapping[] = readSkeletonMappings(
    structure.document,
    structure.nodes.length,
    findings,
  );
  const slots: IHumanoidSlot[] | null = readVrmHumanoid(structure, findings);
  if (slots === null) return mappings;
  return [
    {
      vocabulary: "vrm",
      entries: slots.map(
        (
          { bone, node }: IHumanoidSlot,
        ): IAutoMovieGltfInspection.IMappedJoint => ({
          joint: bone,
          node,
        }),
      ),
    },
    ...mappings,
  ];
}
