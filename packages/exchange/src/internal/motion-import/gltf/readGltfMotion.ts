import type {
  IAutoMovieExternalMotionInspection,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { inspectExternalModelBytes } from "../../gltf/inspectExternalModelBytes";
import { motionNameMap } from "../motionNameMap";
import { readGltfMotionContainer } from "./readGltfMotionContainer";

/**
 * Reads every animation of a glTF or GLB source under `gltf-motion-v1`.
 *
 * A source without a mesh or skin is accepted.
 */
export function readGltfMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IGltf,
  container: IParsedContainer = readGltfMotionContainer(bytes),
): IAutoMovieMotionImport {
  const { nodes, takes }: IAutoMovieExternalMotionInspection =
    inspectExternalModelBytes(
      {
        path: "",
        bytes,
        profile: "gltf-motion-v1",
        ...(options.resolveResource === undefined
          ? {}
          : { resolveResource: options.resolveResource }),
      },
      container,
    ).motion!;
  return { nodes, takes, mapping: motionNameMap(nodes) };
}
