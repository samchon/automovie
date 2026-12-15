import type { IHumanSkinSubStageProfile } from "../IHumanSkinSubStageProfile";

/** Options controlling optional payload sections in a prepared skin archive. */
export interface IHumanSkinEncodeOptions {
  /**
   * Include the F64 material-coordinate chart (`coordinates`) used by
   * `coordinate()`, `locate()`, and self-contact region measurement.
   *
   * Defaults to `true`. Set to `false` for draw-only archives that never query
   * material coordinates or surface locations.
   */
  readonly includeCoordinates?: boolean;

  /**
   * Optional SHA-256 trailer digest function (`32` raw bytes) over the
   * safetensors header and payload, allowing Node hosts to supply native
   * `crypto.createHash("sha256")` without adding `node:` imports to
   * `@automovie/human`. Defaults to the pure-JS SHA-256 implementation.
   */
  readonly digest?: (payload: Uint8Array) => Uint8Array;

  /**
   * Optional bounded sub-stage profiling observer for archive packing
   * (`planAndJson`, `writeTensors`, `digest`). Omission skips all timing and
   * counter collection.
   */
  readonly onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}
