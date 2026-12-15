import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { prepareQuadrupedEarsArchetype } from "../../internal/physical-properties/prepareQuadrupedEarsArchetype";
import { layQuadrupedEarsArchetype } from "../../internal/quadruped-anatomy/layQuadrupedEarsArchetype";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/**
 * Two dimensioned coarse pinna plates rooted in the head capsule.
 *
 * Published ear length/breadth are interpreted as a straight plate's complete
 * base-to-tip centreline and width. A rectangular plate, its thickness and its
 * neutral direction are explicit authored representation choices, not measured
 * ear anatomy. Existing body dimensions, skeletal controls and mass ownership
 * are not changed.
 */
export namespace AutoMovieArchetypeQuadrupedEars {
  /** Measured-reference proportions and explicitly authored plate construction. */
  export interface IProfile {
    /** Complete base-to-tip length divided by reference withers height. */
    length: number;
    /** Complete pinna breadth divided by the same reference withers height. */
    width: number;
    /** Authored rectangular plate thickness divided by current withers height. */
    plateThickness: number;
    /** Authored left-ear direction in neutral model space; right mirrors X. */
    direction: IAutoMovieVector3;
  }

  /** Two admitted plates and their total solid volume, cubic metres. */
  export interface IPrepared {
    /** Two-box volume, cubic metres. */
    readonly volume: number;
    /**
     * Append both admitted metre-space boxes to the builder in the supplied
     * colour. A supplied pair weight is split equally; absent, the builder
     * allocates by volume. Invalid weights refuse before emission; part
     * identity and material admission remain the builder's responsibility.
     */
    emit<Id extends string, Dimension extends string>(
      builder: AutoMovieArchetypeBuilder<Id, Dimension>,
      color: string,
      totalShare?: number,
    ): void;
  }

  /**
   * Add the two plates after admitting all dimensions and both complete roots.
   *
   * @param builder The body builder.
   * @param head Neutral head capsule controls, metres.
   * @param withers Current withers height, metres.
   * @param profile Explicit dimension ratios and authored plate construction.
   * @param color The body's optical colour.
   * @param totalShare Optional complete two-plate weight budget; absent for
   *   existing volume allocation.
   * @throws {RangeError} For invalid or unrepresentable dimensions/direction or
   *   a complete root that cannot fit the head.
   * @throws {Error} When the shared primitive mass owner cannot represent the
   *   positive solid.
   */
  export function lay<Id extends string, Dimension extends string>(
    builder: AutoMovieArchetypeBuilder<Id, Dimension>,
    head: Pick<
      AutoMovieArchetypeQuadrupedBody.IRig,
      "poll" | "nose" | "headRadius"
    >,
    withers: number,
    profile: IProfile,
    color: string,
    totalShare?: number,
  ): void {
    return layQuadrupedEarsArchetype<Id, Dimension>(
      builder,
      head,
      withers,
      profile,
      color,
      totalShare,
    );
  }

  /** Admit complete roots once and retain the dimensions used for emission. */
  export function prepare(
    head: Pick<
      AutoMovieArchetypeQuadrupedBody.IRig,
      "poll" | "nose" | "headRadius"
    >,
    withers: number,
    profile: IProfile,
  ): IPrepared {
    return prepareQuadrupedEarsArchetype(head, withers, profile);
  }
}
