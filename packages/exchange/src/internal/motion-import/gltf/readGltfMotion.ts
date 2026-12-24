import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieMotionImport } from "@automovie/interface";

import type { IGltfStructure } from "../../gltf/IGltfStructure";
import type { IMotionParts } from "../../gltf/IMotionParts";
import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { readGltfStructure } from "../../gltf/readGltfStructure";
import { readMotionParts } from "../../gltf/readMotionParts";
import { motionNameMap } from "../motionNameMap";
import { recordMotionReading } from "../recordMotionReading";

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
  container: IParsedContainer = readGltfContainer(bytes),
  format: "gltf" | "vrma" = "gltf",
): IAutoMovieMotionImport {
  const { resolveResource }: IAutoMovieMotionImport.IGltf = options;
  // A source may request one URI again, and its bytes are stable meanwhile.
  const resources: Map<string, IAutoMovieMotionImport.IResource> = new Map();
  const structure: IGltfStructure = readGltfStructure(
    container,
    resolveResource === undefined
      ? undefined
      : (uri: string): Uint8Array | null => {
          const found: Uint8Array | null = resolveResource(uri);
          if (found !== null && resources.has(uri) === false)
            resources.set(uri, {
              uri,
              digest: AutoMovieGeometryPicture.digestAutoMovieBytes(found),
            });
          return found;
        },
  );
  if (structure.animations.length === 0)
    throw new Error("A glTF motion source needs at least one animation.");
  const findings: IAutoMovieMotionImport.IFinding[] = [];
  const { nodes, takes }: IMotionParts = readMotionParts(structure, findings);
  return {
    reading: recordMotionReading(
      format,
      bytes,
      null,
      [...resources.values()],
      findings,
    ),
    nodes,
    takes,
    mapping: motionNameMap(nodes),
  };
}
