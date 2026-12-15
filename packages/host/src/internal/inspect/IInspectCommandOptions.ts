/** Host-owned options separated from the capture request. */
export interface IInspectCommandOptions {
  /** Subject module path, relative to the production or absolute. */
  module: string;

  /** The port to serve on, or null for a free one. */
  port: number | null;

  /** Props JSON path, relative to the production or absolute, or null. */
  props: string | null;

  /** The request options to serialize into the inspector URL. */
  request: Map<string, string>;
}
