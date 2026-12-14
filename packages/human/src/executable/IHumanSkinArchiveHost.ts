import type { IHumanContactRunner } from "../internal/self-contact/IHumanContactRunner";

/**
 * Optional host services supplied by the CLI preparation child when invoking
 * `prepareHumanSkinArchive` inside Node. Omission runs synchronously in-process
 * with bit-identical output.
 */
export interface IHumanSkinArchiveHost {
  /**
   * Optional deterministic parallel runner (for example backed by Node
   * `worker_threads` with shared read-only mesh buffers) for self-contact
   * field fitting and hinge baking.
   */
  readonly runContact?: IHumanContactRunner;
}
