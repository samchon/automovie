import type { IAutoMovieMotionImport } from "@automovie/interface";

import { readGltfCameraImport } from "../internal/camera-import/readGltfCameraImport";
import { sampleCameraTrack } from "../internal/camera-import/sampleCameraTrack";
import type { IAutoMovieCameraImport } from "./IAutoMovieCameraImport";

/** Reads external glTF/GLB camera tracks, lens parameters and clocks (#8802). */
export namespace AutoMovieIngestCamera {
  /**
   * Reads every camera-bearing node, its ancestor pose tracks, animated
   * `KHR_animation_pointer` lens tracks and source clock from a glTF or GLB
   * container in source units (metres, radians, seconds).
   *
   * Malformed camera records or unsupported pointer targets are reported in
   * `findings`. Each node uses the first animation that moves its pose or lens.
   * Later independent takes are reported and left out.
   *
   * @param bytes Complete glTF or GLB container, borrowed for the read.
   * @param options Access to external buffers.
   */
  export function readGltf(
    bytes: Uint8Array,
    options: IAutoMovieMotionImport.IGltf = {},
  ): IAutoMovieCameraImport {
    return readGltfCameraImport(bytes, options);
  }

  /**
   * Samples one imported camera at `seconds` on its source clock, returning
   * the composed world-space pose, evaluated lens and Film-compatible
   * `IAutoMovieFilmView["lens"]` when sensor size, aspect and finite clip
   * planes are known (never guessing omitted sensor dimensions).
   *
   * @throws RangeError for a nonfinite time, a nonrigid view after removing
   *   axis magnitudes, or a lens outside its projection domain.
   */
  export function sample(
    camera: IAutoMovieCameraImport.ICamera,
    seconds: number,
    options: IAutoMovieCameraImport.ISampleOptions = {},
  ): IAutoMovieCameraImport.ISample {
    return sampleCameraTrack(camera, seconds, options);
  }
}
