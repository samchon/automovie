/** Preview a portable delivery or write it to a new directory. */
export interface IAutoMovieExportCommand {
  /** Route the request to the production's Node host. */
  command: "export";

  /** Host options in their original order. */
  args: string[];
}
