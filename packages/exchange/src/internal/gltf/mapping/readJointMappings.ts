import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { optionalObject } from "../properties/optionalObject";
import type { IHumanoidSlot } from "../rig/IHumanoidSlot";
import { admitVrmHumanoid } from "../rig/admitVrmHumanoid";
import { vrmHumanoidBones } from "../rig/vrmHumanoidBones";
import { readSkeletonMappings } from "./readSkeletonMappings";

/**
 * Reads every map from joint names to nodes that the file declares.
 *
 * Node names are never read as a map. A file that declares a VRM humanoid must
 * keep that standard's own rules.
 */
export function readJointMappings({
  document,
  nodes,
  parentByIndex,
}: IGltfStructure): IAutoMovieGltfInspection.IMapping[] {
  const mappings: IAutoMovieGltfInspection.IMapping[] = readSkeletonMappings(
    document,
    nodes.length,
  );
  const extensions: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  if (extensions.VRMC_vrm === undefined && extensions.VRM === undefined)
    return mappings;
  const slots: IHumanoidSlot[] = vrmHumanoidBones(document, nodes);
  admitVrmHumanoid(slots, parentByIndex, "VRM humanoid");
  return [
    {
      vocabulary: "vrm",
      entries: slots.map(
        ({ bone, node }: IHumanoidSlot): IAutoMovieGltfInspection.IMappedJoint => ({
          joint: bone,
          node,
        }),
      ),
    },
    ...mappings,
  ];
}
