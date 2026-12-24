import type { IAutoMovieMotionImport } from "@automovie/interface";

import { inspectGltfBytes } from "../internal/gltf/inspectGltfBytes";
import type { IAutoMovieGltfInspection } from "./IAutoMovieGltfInspection";

/** Reads glTF and GLB files, VRM included. */
export namespace AutoMovieIngestGltf {
  /**
   * Reads what a file holds, whatever it shows.
   *
   * Nodes, skins, declared joint maps and animations are read whenever they are
   * present. No name of a file, node or joint decides anything. A VRM 0.x model,
   * which faces -Z, is turned to +Z with its clips. A part that breaks the format is
   * mended or left out, and a finding names it. Material links and image pixels are
   * left to the program that draws.
   *
   * @param bytes Complete container, borrowed for the read.
   * @param options Access to external buffers and images.
   * @returns Owned facts and findings.
   * @throws On bytes that are no glTF 2.0 container.
   */
  export function inspect(
    bytes: Uint8Array,
    options: IAutoMovieMotionImport.IGltf = {},
  ): IAutoMovieGltfInspection {
    return inspectGltfBytes(bytes, options.resolveResource);
  }
}
