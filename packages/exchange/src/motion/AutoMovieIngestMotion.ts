import type {
  IAutoMovieClipMap,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import { readBvhMotion } from "../internal/motion-import/bvh/readBvhMotion";
import { readGltfMotion } from "../internal/motion-import/gltf/readGltfMotion";
import { readVrmaMotion } from "../internal/motion-import/gltf/readVrmaMotion";
import { ownClipMap } from "../internal/motion-import/ownClipMap";
import { prepareClip } from "../internal/motion-import/prepareClip";

/** Reads motion files of any body and prepares a take for the fit to a rig. */
export namespace AutoMovieIngestMotion {
  /**
   * Reads a BVH file at its own frame times.
   *
   * A position channel replaces that axis of the joint's offset. The motion ends
   * before the first row that cannot be read, overflows the clock, or would exceed
   * `maxValues`, keeping every earlier complete row and the decoded nodes with findings.
   *
   * @param bytes Complete file, borrowed for the read.
   * @param options Length unit, facing and size limit, which BVH cannot state.
   * @returns Owned nodes and one take. No take if no row can be read.
   * @throws On a hierarchy that cannot be read, or a length unit or limit that is not
   *   positive.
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
   * with its clips. The findings say so and name every part that breaks the format, with
   * how it was read instead.
   *
   * @param bytes Complete container, borrowed for the read.
   * @param options Access to external buffers.
   * @returns Owned nodes and takes.
   * @throws On bytes that are no glTF 2.0 container.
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
   * @returns Owned nodes, takes, declared bones, expressions and gaze. A file without
   *   the `VRMC_vrm_animation` extension gives what {@link readGltf} does.
   * @throws As {@link readGltf} does.
   */
  export function readVrma(
    bytes: Uint8Array,
    options: IAutoMovieMotionImport.IGltf = {},
  ): IAutoMovieMotionImport {
    return readVrmaMotion(bytes, options);
  }

  /**
   * Prepares one take for any number of rigs.
   *
   * Pass `clip` and `links` to `AutoMovieKinematicsClipFitting.fit` with each rig and the
   * map that says which node stands for which link. `declared` proposes what the file
   * itself says, and {@link AutoMovieIngestJoints} what names suggest. No joint is asked
   * for, and several bodies may stand in one file.
   *
   * A pinned file other than the one read and a take that the file does not have are told
   * in `findings`. The take is then that of the bytes at hand, or one that moves nothing.
   *
   * @param selection Source, take and pinned file.
   * @returns The take and the tree as the file states them, with a receipt whose key
   *   names their content.
   */
  export function prepare(
    selection: IAutoMovieMotionImport.ISelection,
  ): IAutoMovieMotionImport.IPrepared {
    return prepareClip(selection);
  }

  /**
   * Maps a take to the model with which it came, of any body.
   *
   * Every node goes to the link of its own name, and a node that moves against its parent
   * slides there. Pass the map to `AutoMovieKinematicsClipFitting.fit` with a rig whose
   * links and joints have the ids of the nodes.
   *
   * @param prepared Take and tree of {@link prepare}.
   * @returns A new map, which the caller may change.
   */
  export function ownMap(
    prepared: Pick<IAutoMovieMotionImport.IPrepared, "clip" | "links">,
  ): IAutoMovieClipMap {
    return ownClipMap(prepared.clip, prepared.links);
  }
}
