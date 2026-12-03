/** Draw and encode one production subject. */
export interface IAutoMovieRenderCommand {
  /** Select the render option reader and video delivery path. */
  command: "render";

  /** Remaining tokens in order. Render validates them during execution. */
  args: string[];
}
