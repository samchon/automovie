import { type IHumanSkinPrepareOutcome } from "./IHumanSkinPrepareOutcome";
import { type IHumanSkinPrepareRequest } from "./IHumanSkinPrepareRequest";

/**
 * Run one preparation outside the CLI host's process.
 *
 * The skin cache plugin replaces this seam in tests; production wiring spawns
 * a plain `node` child executing an esbuild bundle of the entry.
 */
export type IHumanSkinPrepareRunner = (
  request: IHumanSkinPrepareRequest,
) => Promise<IHumanSkinPrepareOutcome>;
