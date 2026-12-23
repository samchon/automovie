import { type IPageArchiveOutcome } from "./IPageArchiveOutcome";
import { type IPageArchiveRequest } from "./IPageArchiveRequest";

/**
 * Run one preparation outside the CLI host's process.
 *
 * The archive plugin replaces this seam in tests; production wiring spawns
 * a plain `node` child executing an esbuild bundle of the entry.
 */
export type IPageArchiveRunner = (
  request: IPageArchiveRequest,
) => Promise<IPageArchiveOutcome>;
