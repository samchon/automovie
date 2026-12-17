/** Unit outward normal and supporting offset relative to the band centre. */
export interface IGarmentPlane {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly offset: number;
  readonly corners: readonly number[];
  /** If present, test the weighted material point instead of every corner. */
  readonly weights?: readonly number[];
}
