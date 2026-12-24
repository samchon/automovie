/** A command the production's own host runs. */
export interface IAutoMovieProductionCommand {
  /** Forward the request to the installed host. */
  command: "production";

  /**
   * Every token as typed, starting with the command name. The host answers for
   * names and options, so a production can offer commands this launcher does
   * not know.
   */
  args: string[];
}
