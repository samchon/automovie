import type {
  IAutoMovieIngestResult,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import type { Document } from "@gltf-transform/core";

import { ingestGltfDocument } from "../internal/gltf-document/ingestGltfDocument";
import { readGltfHumanoidSkeleton } from "../internal/gltf-document/readGltfHumanoidSkeleton";

/** Maps parsed glTF documents to AutoMovie nodes, clips and humanoid bones. */
export namespace AutoMovieIngestDocument {
  /**
   * Maps a parsed glTF document to new node and animation records.
   *
   * Preserves local transforms, interpolation and key times in seconds.
   * Decodes normalized accessors.
   *
   * @param doc Parsed document, borrowed for the mapping.
   * @returns Owned graph and clip records.
   * @throws On an unsupported or malformed animation channel or sampler.
   */
  export function ingestDocument(doc: Document): IAutoMovieIngestResult {
    return ingestGltfDocument(doc);
  }

  /**
   * Maps skin joints to humanoid slots, taking the first claimant of each slot.
   *
   * Supply finite transforms with unit quaternions. Rest transforms compose
   * helpers up to the nearest mapped ancestor and drop shear. Roots keep local
   * transforms.
   *
   * @param doc Parsed document, borrowed for the mapping.
   * @param skeletonId Returned skeleton id, defaults to `"skeleton"`.
   * @returns The mapped skeleton or `null` when no joint maps to hips.
   * @throws On a cycle encountered while searching mapped ancestors.
   */
  export function humanoidSkeleton(
    doc: Document,
    skeletonId: string = "skeleton",
  ): IAutoMovieSkeleton | null {
    return readGltfHumanoidSkeleton(doc, skeletonId);
  }
}
