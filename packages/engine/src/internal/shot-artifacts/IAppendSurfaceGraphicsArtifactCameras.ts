export interface IAppendSurfaceGraphicsArtifactCameras {
  /**
   * Ids of the scene's cameras.
   */
  ids: ReadonlySet<string>;

  /**
   * The shot's own camera, when known.
   */
  shot?: string;
}
