/** Validated command options before loading a production module. */
export interface IExportCommandOptions {
  /** Production-relative source module. */
  readonly module: string;
  /** A missing destination selects a preview without publication. */
  readonly out?: string;
  /** Optional audit sidecar in the published directory. */
  readonly report?: string;
  /** Name of the format. Its absence selects the one that the module asks for. */
  readonly format?: string;
  /** Suppress all grants on a strict run. */
  readonly strict: boolean;
  /** Additional byte ceiling, never a relaxation of the original. */
  readonly maximum?: number;
}
