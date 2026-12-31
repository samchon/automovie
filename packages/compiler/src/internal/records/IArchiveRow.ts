import type { IRead } from "./IRead";

/** One answer as it is kept beyond a session, with what decides whether it is right. */
export interface IArchiveRow {
  /** Which computation made it, and the version of its input. */
  readonly name: string;
  readonly version: string;

  /** Everything that it read in the declarations, each place once. */
  readonly reads: readonly IRead[];

  /** Original query graph identity when the request also observed this answer. */
  readonly dependency?: string;

  /** The answer with its findings, encoded by itself, so that only a right one is decoded. */
  readonly answer: Uint8Array;
}
