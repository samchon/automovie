import type { IAutoMovieMotionImport } from "@automovie/interface";

import type { IMotionParts } from "../../gltf/IMotionParts";
import { readMotionParts } from "../../gltf/readMotionParts";
import type { IHumanoidSlot } from "../../gltf/rig/IHumanoidSlot";
import { readVrmHumanoid } from "../../gltf/rig/readVrmHumanoid";
import { recordMotionReading } from "../recordMotionReading";
import type { IGltfMotionSource } from "./IGltfMotionSource";
import { openGltfMotion } from "./openGltfMotion";

/**
 * Reads the nodes and every animation of a glTF or GLB source.
 *
 * A source without a mesh or skin is accepted. What the reader had to change or leave
 * out is listed in the findings of the reading.
 *
 * @param format The container the caller interprets the source as.
 */
export function readGltfMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IGltf,
  opened: IGltfMotionSource = openGltfMotion(bytes, options),
  format: "gltf" | "vrma" = "gltf",
): IAutoMovieMotionImport {
  const { structure, resources, findings }: IGltfMotionSource = opened;
  if (structure.animations.length === 0)
    findings.push({
      path: "animations",
      reason: "The file has no animation, so it gives its nodes without a clip.",
    });
  const { nodes: inspected, takes } = readMotionParts(structure, findings);
  const nodes: IMotionParts["nodes"] = inspected.map(
    ({ id, index, name, parent, transform }) => ({ id, index, name, parent, transform }),
  );
  const vrmSlots: IHumanoidSlot[] | null =
    format === "gltf" ? readVrmHumanoid(structure, findings) : null;
  const pairs: IAutoMovieMotionImport.IDeclaredPair[] =
    vrmSlots === null
      ? []
      : vrmSlots.map(
          ({ bone, node }: IHumanoidSlot): IAutoMovieMotionImport.IDeclaredPair => ({
            from: nodes[node]!.id,
            name: bone,
          }),
        );
  return {
    reading: recordMotionReading(format, bytes, null, resources, findings),
    nodes,
    takes,
    declared: { pairs, channels: [], gaze: null },
  };
}
