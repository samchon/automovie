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
 *
 * A VRM 0.x model faces the opposite way to glTF and VRM 1.0. Its nodes are read
 * as they stand, and a finding says so.
 *
 * Reference: vrm-c's `vrm-specification` at 94e82dd346, `0.0/README.md:238`
 * ("Model faces towards -Z direction") and `VRMC_vrm-1.0/tpose.md`, definition
 * 1.1 (toward +Z).
 */
export function readJointMappings(
  { document, nodes, parentByIndex }: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieGltfInspection.IMapping[] {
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
  if (extensions.VRMC_vrm === undefined)
    findings.push({
      path: "extensions.VRM",
      reason:
        "A VRM 0.x model faces -Z, while glTF and VRM 1.0 models face +Z. " +
        "The nodes were read as they stand; turn the model by 180 degrees about Y to face +Z.",
    });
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
