/**
 * One thing a frame draws, of any kind.
 *
 * Its maker states what the mask and the inventory need: its name, whose it is,
 * which objects of the renderer hold it and what they cost.
 */
export interface IAutoMovieRenderDrawable {
  /**
   * Semantic id, unique among everything the frame draws. The mask gives it one
   * colour and the inventory bills its cost to it.
   */
  readonly id: string;

  /** What it is, in the author's words, such as `smoke` or `hair`. */
  readonly kind: string;

  /** Name to show beside the id, or `null` for none. */
  readonly label: string | null;

  /** Semantic id of what it belongs to, such as `node:house`, or `null`. */
  readonly owner: string | null;

  /** Names of the renderer's objects that draw it and nothing else. */
  readonly nodes: readonly string[];

  /** Material ids that these objects bind. */
  readonly materials: readonly string[];

  /**
   * The most it costs in any frame, or `null` when its maker has not measured it,
   * which leaves these metrics of the inventory without a number.
   */
  readonly cost: IAutoMovieRenderDrawable.ICost | null;
}
export namespace IAutoMovieRenderDrawable {
  /** What the objects of one drawable submit, each a whole number. */
  export interface ICost {
    /**
     * Triangles over all instances.
     *
     * @minimum 0
     */
    readonly triangles: number;

    /**
     * Vertices over all instances.
     *
     * @minimum 0
     */
    readonly vertices: number;

    /**
     * Draw submissions.
     *
     * @minimum 0
     */
    readonly drawCalls: number;

    /**
     * Instance records.
     *
     * @minimum 0
     */
    readonly instanceSlots: number;

    /**
     * Bytes of its geometry buffers, each shared one once.
     *
     * @minimum 0
     */
    readonly geometryBytes: number;
  }
}
