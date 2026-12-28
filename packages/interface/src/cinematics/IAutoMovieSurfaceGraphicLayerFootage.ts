import type { IAutoMovieSurfaceGraphicLayer } from "./IAutoMovieSurfaceGraphicLayer";

/**
 * Decoded moving footage or an ordered image sequence shown inside a surface
 * graphic box at a declared frame rate, with optional trim, playback rate and
 * end behaviour.
 */
export interface IAutoMovieSurfaceGraphicLayerFootage
  extends IAutoMovieSurfaceGraphicLayer.IBox {
  /** Discriminant. */
  readonly kind: "footage";

  /** Decoded footage asset or ordered sequence of frame image asset ids. */
  readonly source:
    | IAutoMovieSurfaceGraphicLayerFootage.IDecoded
    | IAutoMovieSurfaceGraphicLayerFootage.ISequence;

  /**
   * Native frame rate of the footage in frames per second.
   *
   * @exclusiveMinimum 0
   */
  readonly fps: number;

  /**
   * Source start offset in seconds shown at screen second 0; 0 when absent.
   *
   * @minimum 0
   */
  readonly trimStart?: number;

  /** Optional exclusive source end second. Absent uses the full clip length. */
  readonly trimEnd?: number;

  /**
   * Playback speed multiplier relative to the showing shot's clock; 1 when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  readonly rate?: number;

  /** Behaviour once the mapped source second reaches or passes the end of the clip. */
  readonly afterEnd: "hold" | "loop" | "dark";
}

export namespace IAutoMovieSurfaceGraphicLayerFootage {
  /** In-memory decoded video/footage asset reference. */
  export interface IDecoded {
    readonly type: "decoded";
    /** Asset identifier of the decoded footage stream. */
    readonly asset: string;
  }

  /** Ordered list of still image asset identifiers forming one clip. */
  export interface ISequence {
    readonly type: "sequence";
    /**
     * Ordered frame image asset identifiers.
     *
     * @minItems 1
     */
    readonly frames: readonly [string, ...string[]];
  }
}
