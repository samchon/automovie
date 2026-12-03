/** Bundle a production's own page for deployment. */
export interface IAutoMovieBuildCommand {
  /** Select the production page build. */
  command: "build";

  /** Remaining tokens in order. Build refuses any token during execution. */
  args: string[];
}
