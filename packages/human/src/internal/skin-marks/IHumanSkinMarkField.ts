import type { IHumanPlacedSkinMark } from "./IHumanPlacedSkinMark";

/**
 * One kind of seeded mark as the general law reads it. Every kind is a value of
 * this type; the law knows none of them.
 */
export interface IHumanSkinMarkField {
  /** Name in messages. */
  readonly name: string;

  /** Second word of the Philox key. No two fields of one skin share it. */
  readonly stream: number;

  /** Pattern, an unsigned 32-bit integer. */
  readonly seed: number;

  /**
   * Share of the full density per vertex, in `[0, 1]`, interpolated linearly over
   * each triangle.
   */
  readonly weights: ArrayLike<number>;

  /**
   * How many marks the full amount holds.
   *
   * - `density`: a Poisson count at this many per rest square centimetre.
   * - `ranked`: exactly this many over the body, a whole number.
   * - `placed`: these marks at their places, which read neither the weights nor the amount.
   */
  readonly population:
    | { readonly type: "density"; readonly perSquareCm: number }
    | { readonly type: "ranked"; readonly count: number }
    | { readonly type: "placed"; readonly marks: readonly IHumanPlacedSkinMark[] };

  /** Share of the full population, in `[0, 1]`. */
  readonly amount: number;

  /** Growth of `amount` over which a mark comes in; zero, at once. */
  readonly fade: number;

  /** Whether a mark comes in by growing from a point at its full depth; omitted, it deepens at its full size. */
  readonly spreads?: boolean;

  /** Diameter of the largest mark, millimetres. */
  readonly diameterMm: number;

  /** Largest diameter over the smallest, at least one. */
  readonly spread: number;

  /** Coverage of a full mark, in `[0, 1]`. */
  readonly contrast: number;

  /** Share of its contrast that the faintest mark lacks, in `[0, 1)`. */
  readonly variation: number;

  /** Radius of the disc that blurs a mark over the mark's own radius, in `[0, 1]`. */
  readonly softness: number;

  /** Largest shift of the outline over the mark's own radius, in `[0, 1)`. */
  readonly irregularity: number;

  /** Height of the skin under full coverage, metres; below zero, a pit. */
  readonly relief: number;

  /** One per triangle that no mark reaches; omitted, none. */
  readonly closed?: Uint8Array;
}
