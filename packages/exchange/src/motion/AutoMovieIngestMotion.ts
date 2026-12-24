import type { IAutoMovieMotionImport } from "@automovie/interface";

import { readBvhMotion } from "../internal/motion-import/bvh/readBvhMotion";
import { readGltfMotion } from "../internal/motion-import/gltf/readGltfMotion";
import { readVrmaMotion } from "../internal/motion-import/gltf/readVrmaMotion";
import { prepareImportedMotion } from "../internal/motion-import/prepareImportedMotion";

/** Reads humanoid motion files and converts a confirmed take to clinical motion. */
export namespace AutoMovieIngestMotion {
  /**
   * Reads a BVH file at its own frame times.
   *
   * A position channel replaces that axis of the joint's offset.
   *
   * @param bytes Complete UTF-8 file, borrowed for the read.
   * @param options Length unit, facing and size limit, which BVH cannot state.
   * @returns Owned nodes, one take and proposed bones.
   * @throws On malformed text, an invalid option or an exceeded limit.
   */
  export function readBvh(
    bytes: Uint8Array,
    options: IAutoMovieMotionImport.IBvh,
  ): IAutoMovieMotionImport {
    return readBvhMotion(bytes, options);
  }

  /**
   * Reads every animation of a glTF or GLB file, told apart by content.
   *
   * No mesh or skin is required. A VRM 0.x model, which faces -Z, is turned to +Z
   * with its clips, and the findings say so.
   *
   * @param bytes Complete container, borrowed for the read.
   * @param options Access to external buffers.
   * @returns Owned nodes, takes and proposed bones.
   * @throws On a malformed container, node or animation, or without one.
   */
  export function readGltf(
    bytes: Uint8Array,
    options: IAutoMovieMotionImport.IGltf = {},
  ): IAutoMovieMotionImport {
    return readGltfMotion(bytes, options);
  }

  /**
   * Reads a VRM animation with the bones, expressions and gaze it declares.
   *
   * @param bytes Complete glTF or GLB container, borrowed for the read.
   * @param options Access to external buffers.
   * @returns Owned nodes, takes, declared bones, expressions and gaze.
   * @throws As {@link readGltf} does, and on a missing, unsupported or invalid
   *   `VRMC_vrm_animation` extension.
   */
  export function readVrma(
    bytes: Uint8Array,
    options: IAutoMovieMotionImport.IGltf = {},
  ): IAutoMovieMotionImport {
    return readVrmaMotion(bytes, options);
  }

  /**
   * Converts one confirmed take once, for any number of target figures.
   *
   * Pass the result to Core retargeting with each target. Mapped source rests
   * must hold the VRM T-pose, with any local axes. The returned skeleton keeps
   * their joint positions and drops their rest rotations.
   *
   * @param selection Source, take, confirmed bones and identities.
   * @returns The normalized skeleton, its motion, every track left out and a
   *   receipt whose key names everything that decided them.
   * @throws On a pinned file other than the one read, an unknown take, an invalid
   *   mapping, mixed interpolation laws, or an animated node without a bone above
   *   a mapped one.
   */
  export function prepare(
    selection: IAutoMovieMotionImport.ISelection,
  ): IAutoMovieMotionImport.IPrepared {
    return prepareImportedMotion(selection);
  }
}
