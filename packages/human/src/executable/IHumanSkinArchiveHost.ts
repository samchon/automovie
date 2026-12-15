import type { IAutoMovieHumanF1 } from "@automovie/interface";

import type { IHumanContactRunner } from "../internal/self-contact/IHumanContactRunner";

import type { IHumanPieceTask } from "./IHumanPieceTask";

/**
 * Optional host services supplied by the CLI preparation child when invoking
 * `prepareHumanSkinArchive` inside Node. Omission runs synchronously in-process
 * with bit-identical output.
 */
export interface IHumanSkinArchiveHost {
  /** Return detached pieces in task order after the main-thread body finishes. */
  runPieces?<T>(
    tasks: readonly IHumanPieceTask[],
    body: () => T,
  ): [T, IAutoMovieHumanF1.IPiece[][]];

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
   * with construction before the first independent piece batch.
   */
  readonly onPhase?: (name: string) => void;

  /**
   * Optional 32-byte SHA-256 trailer digest function forwarded into
   * `AutoMovieHumanPreparedSkin.encode`, allowing Node hosts to supply native
   * `crypto.createHash("sha256")` without adding `node:` imports to
   * `@automovie/human`. Omission falls back to the pure-JS SHA-256 pass.
   */
  readonly digest?: (payload: Uint8Array) => Uint8Array;
}
