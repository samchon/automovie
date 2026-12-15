/**
 * Contiguous bilinear sampling grid for a distal digit skin surface.
 *
 * Cell `(i, j)` stores world `[x, y, z]` coordinates in mm at offsets
 * `3 * (i * phaseSamples + j)` for station `first + pitch * i`
 * (`0 <= i < rows`) and phase `2 * pi * j / phaseSamples`
 * (`0 <= j < phaseSamples`).
 */
export interface IHumanNailSkinGrid {
  /** Contiguous `rows * phaseSamples * 3` world-coordinate buffer in mm. */
  readonly net: Float64Array;
  /** Number of uniformly spaced station rows along the distal digit. */
  readonly rows: number;
  /** Number of uniformly spaced periodic phase columns around each station. */
  readonly phaseSamples: number;
  /** First station coordinate in mm (`row 0`). */
  readonly first: number;
  /** Uniform station spacing in mm between adjacent rows. */
  readonly pitch: number;
}
