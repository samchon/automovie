interface IPublishRenderAttemptPathsControls {
  /**
   * The staged folder of frames and record.
   */
  candidate: string;

  /**
   * Where the folder is published, `<out>/controls`.
   */
  installed: string;

  /**
   * Staging path the former folder waits at.
   */
  previous: string;
}

export interface IPublishRenderAttemptPaths {
  /**
   * The staged encoded film.
   */
  candidate: string;

  /**
   * Where the film is published.
   */
  video: string;

  /**
   * The staged report.
   */
  pendingReport: string;

  /**
   * Where the report is published.
   */
  report: string;

  /**
   * Staging path the former film waits at.
   */
  previous: string;

  /**
   * The attempt's control folder, when it drew control channels.
   */
  controls?: IPublishRenderAttemptPathsControls;
}
