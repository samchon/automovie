import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieExternalMotionInspection,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { inspectExternalModelBytes } from "../../gltf/inspectExternalModelBytes";
import { motionNameMap } from "../motionNameMap";
import { recordMotionReading } from "../recordMotionReading";
import { readGltfMotionContainer } from "./readGltfMotionContainer";

/**
 * Reads every animation of a glTF or GLB source under `gltf-motion-v1`.
 *
 * A source without a mesh or skin is accepted.
 *
 * @param format The container the caller interprets the source as.
 */
export function readGltfMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IGltf,
  container: IParsedContainer = readGltfMotionContainer(bytes),
  format: "gltf" | "vrma" = "gltf",
): IAutoMovieMotionImport {
  const { resolveResource }: IAutoMovieMotionImport.IGltf = options;
  // A source may request one URI again, and its bytes are stable meanwhile.
  const resources: Map<string, IAutoMovieMotionImport.IResource> = new Map();
  const { nodes, takes }: IAutoMovieExternalMotionInspection =
    inspectExternalModelBytes(
      {
        path: "",
        bytes,
        profile: "gltf-motion-v1",
        ...(resolveResource === undefined
          ? {}
          : {
              resolveResource: (uri: string): Uint8Array | null => {
                const found: Uint8Array | null = resolveResource(uri);
                if (found !== null && resources.has(uri) === false)
                  resources.set(uri, {
                    uri,
                    digest: AutoMovieGeometryPicture.digestAutoMovieBytes(found),
                  });
                return found;
              },
            }),
      },
      container,
    ).motion!;
  return {
    reading: recordMotionReading(format, bytes, null, [...resources.values()]),
    nodes,
    takes,
    mapping: motionNameMap(nodes),
  };
}
