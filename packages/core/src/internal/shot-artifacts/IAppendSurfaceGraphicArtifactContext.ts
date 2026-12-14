export interface IAppendSurfaceGraphicArtifactContext {
  /**
   * Ids of the shot's font sources; absent, the font id is not resolved.
   */
  fonts?: ReadonlySet<string>;

  /**
   * Ids of the scene's cameras; absent, the feed camera is not resolved.
   */
  cameras?: ReadonlySet<string>;

  /**
   * The shot's own camera, which no feed may show.
   */
  camera?: string;
}
