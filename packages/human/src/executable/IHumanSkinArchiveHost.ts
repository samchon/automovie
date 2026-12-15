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

  /**
   * Optional phase lifecycle hook invoked as `prepareHumanSkinArchive` enters
   * each preparation stage (`construction`, `realization`, `pieces`, `prepare`,
   * `encode`, `contact.*`), allowing hosts to overlap deferred worker spawning
   * with post-realization work without contending with single-threaded
   * construction and realization.
   */
  readonly onPhase?: (name: string) => void;
}
