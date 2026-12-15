/**
 * Unit camera-space normals written as `rgb = n * 0.5 + 0.5`, +x right, +y up
 * and +z toward the camera, with no colour conversion; the background is
 * black.
 */
export interface IAutoMovieControlRecordNormalCamera {
  /** The pass. */
  pass: "normal";

  /** Camera-space normals, half-offset into RGB. */
  kind: "camera";
}
