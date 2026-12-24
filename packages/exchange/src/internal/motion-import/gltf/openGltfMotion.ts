import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieMotionImport } from "@automovie/interface";

import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { readGltfStructure } from "../../gltf/readGltfStructure";
import type { IGltfStructure } from "../../gltf/IGltfStructure";
import type { IGltfMotionSource } from "./IGltfMotionSource";

/** Reads the structure of a glTF or GLB source and identifies every file it loads. */
export function openGltfMotion(
  bytes: Uint8Array,
  { resolveResource }: IAutoMovieMotionImport.IGltf,
): IGltfMotionSource {
  const findings: IAutoMovieMotionImport.IFinding[] = [];
  // A source may request one URI again, and its bytes are stable meanwhile.
  const resources: Map<string, IAutoMovieMotionImport.IResource> = new Map();
  const structure: IGltfStructure = readGltfStructure(
    readGltfContainer(bytes, findings),
    findings,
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
  return { structure, findings, resources: [...resources.values()] };
}
