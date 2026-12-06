/**
 * The cameras a surface graphic's feed layer may name: one of `ids`, other
 * than the shot's own camera `shot`.
 */
export interface IAdmitPerformShotSurfacesCameras {
  ids: ReadonlySet<string>;

  shot?: string;
}
