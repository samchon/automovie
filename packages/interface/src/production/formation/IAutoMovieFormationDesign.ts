import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelLod } from "../subject/IAutoMovieModelLod";
import type { IAutoMovieFormationBlock } from "./IAutoMovieFormationBlock";
import type { IAutoMovieFormationLayout } from "./IAutoMovieFormationLayout";

/** A unit-level formation whose members are deterministic derived slots. */
export interface IAutoMovieFormationDesign {
  /** Non-blank stable formation id, unique under portable case folding. */
  id: string;

  /** Existing model group id enforced on every derived slot, including heroes. */
  model: string;

  /**
   * Levels of detail of the members that no actor of their own replaces, finest
   * first, in strictly descending `minimumPixels` with 0 on the last. The order
   * is not checked. Omitted or empty draws `model` at every size.
   */
  lod?: IAutoMovieModelLod[];

  /**
   * Positive integer number of derived slots. Generated output stores bounded
   * chunks and hero exceptions; anonymous slots are regenerated from index and
   * seed and rendered through instancing.
   *
   * @minimum 1
   * @multipleOf 1
   */
  count: number;

  /**
   * Compact layout with only the parameters its algorithm consumes. Line,
   * column and wedge own explicit spacing; arc separation follows radius and
   * angle, while scatter density follows count and radius.
   */
  layout: IAutoMovieFormationLayout;

  /**
   * Blocks of slots in place of the one layout: slot `i` is block `k`'s slot
   * `i` minus the counts of the blocks before it, laid by the block's layout
   * and placed by its offset and facing in the design's frame
   * (`IAutoMovieFormationBlock`); the counts sum to `count`. The one `layout`
   * lays every slot when absent, and a reader that does not know blocks reads
   * the design as that layout.
   */
  blocks?: IAutoMovieFormationBlock[];

  /** Formation origin in world-space meters. */
  anchor: IAutoMovieVector3;

  /** Finite world-space heading in degrees. */
  facingDeg: number;

  /**
   * Share of the ground's normal that a member's up axis takes. Absent and 0
   * keep it vertical, as a person stands on a slope; 1 sets it square to the
   * ground, as a car.
   *
   * @minimum 0
   * @maximum 1
   */
  lean?: number;

  /**
   * Integer deterministic seed from zero through `MAX_SAFE_INTEGER`.
   *
   * @minimum 0
   * @maximum 9007199254740991
   * @type int64
   */
  seed: number;

  /** Slots promoted to named hero actors. */
  heroOverrides: Array<IAutoMovieFormationDesign.IHeroOverride>;
}

/** Named shapes of `IAutoMovieFormationDesign`. */
export namespace IAutoMovieFormationDesign {
  /** The `heroOverrides` of `IAutoMovieFormationDesign`. */
  export interface IHeroOverride {
    /** Unique zero-based slot strictly below this formation's count. */
    slot: number;

    /** Non-blank actor id, unique among this formation's hero overrides. */
    actor: string;
  }
}
