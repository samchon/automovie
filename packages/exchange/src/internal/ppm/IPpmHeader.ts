/** Parsed Netpbm raw P6 header locating one frame's raster payload without reading pixels. */
export interface IPpmHeader {
  readonly width: number;
  readonly height: number;
  readonly maximum: number;
  readonly rasterStart: number;
  readonly rasterEnd: number;
  readonly expectedSamples: number;
  readonly sampleBytes: 1 | 2;
}
