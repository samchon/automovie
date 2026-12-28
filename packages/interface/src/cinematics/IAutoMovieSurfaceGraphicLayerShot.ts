import type { IAutoMovieSurfaceGraphicLayer } from "./IAutoMovieSurfaceGraphicLayer";

/**
 * Another declared shot shown inside a surface graphic box on the showing
 * shot's clock, with optional source trim, playback rate and end behaviour.
 *
 * A screen standing inside the shown shot draws its graphic background (one
 * level deep). Direct or indirect self-reference cycles are reported with their
 * chain.
 */
export interface IAutoMovieSurfaceGraphicLayerShot
  extends IAutoMovieSurfaceGraphicLayer.IBox {
  /** Discriminant. */
  readonly kind: "shot";

  /** Identifier of the referenced shot to render into this box. */
  readonly shot: string;

  /**
   * Source start offset in seconds within {@link shot} shown at screen second
   * 0; 0 when absent.
   *
   * @minimum 0
   */
  readonly trimStart?: number;

  /**
   * Optional exclusive source end second within {@link shot}. Absent uses the
   * full duration of {@link shot}.
   */
  readonly trimEnd?: number;

  /**
   * Playback speed multiplier relative to the showing shot's clock (for
   * example `0.5` for half speed); 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly rate?: number;

  /** Behaviour once the mapped source second reaches or passes the end of the trim. */
  readonly afterEnd: "hold" | "loop" | "dark";

  /**
   * Target render height in pixels, a positive integer.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly pixels: number;
}
