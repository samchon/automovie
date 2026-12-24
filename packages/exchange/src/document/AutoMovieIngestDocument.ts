import type {
  IAutoMovieIngestResult,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import type { Document } from "@gltf-transform/core";

import { ingestGltfDocument } from "../internal/gltf-document/ingestGltfDocument";
import { readGltfHumanoidSkeleton } from "../internal/gltf-document/readGltfHumanoidSkeleton";
import { readGltfSkeletons } from "../internal/gltf-document/readGltfSkeletons";
import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";
import type { IAutoMovieDocumentSkeleton } from "./IAutoMovieDocumentSkeleton";

/**
 * Maps parsed glTF documents to AutoMovie nodes, clips and skeletons.
 *
 * A parsed document keeps no extension that its parser does not know, so a VRM 0.x
 * model cannot be told from others and still faces -Z. `AutoMovieIngestGltf.inspect`
 * reads the bytes and turns it.
 */
export namespace AutoMovieIngestDocument {
  /**
   * Maps a parsed glTF document to new node and animation records.
   *
   * Preserves local transforms, interpolation and key times in seconds.
   * Decodes normalized accessors. A loop of nodes is opened at one of them, and an
   * animation channel that breaks the format is left out.
   *
   * @param doc Parsed document, borrowed for the mapping.
   * @returns Owned graph and clip records with what could not be read as written.
   */
  export function ingestDocument(doc: Document): IResult {
    return ingestGltfDocument(doc);
  }

  /** The nodes and clips of a document. */
  export interface IResult extends IAutoMovieIngestResult {
    /** What breaks the format and how it was read. Absent if nothing does. */
    findings?: IAutoMovieGltfInspection.IFinding[];
  }

  /**
   * Reads the skeleton of every skin, whatever body it moves.
   *
   * No joint is renamed, folded or dropped. `AutoMovieIngestJoints` maps the names
   * to a rig. A joint without a bind matrix gets the identity.
   *
   * @param doc Parsed document, borrowed for the read.
   * @returns One owned skeleton for each skin, in file order, with its findings.
   */
  export function skeletons(doc: Document): IAutoMovieDocumentSkeleton[] {
    return readGltfSkeletons(doc);
  }

  /**
   * Maps skin joints to humanoid slots, taking the first claimant of each slot.
   *
   * `skeletons` reads any other body, and every joint of this one.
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
