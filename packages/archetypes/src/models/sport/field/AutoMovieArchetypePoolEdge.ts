import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { POOL_EDGE_BANDS } from "../../../internal/field-and-court/POOL_EDGE_BANDS";
import { POOL_EDGE_UNITS } from "../../../internal/field-and-court/POOL_EDGE_UNITS";
import { createPoolEdgeArchetype } from "../../../internal/field-and-court/createPoolEdgeArchetype";

/** The edge of a swimming pool: its deck and wall, or a starting block to dive from. */
export namespace AutoMovieArchetypePoolEdge {
  /**
   * The kinds:
   *
   * - `deckEdge`: the pool's deck edge alone.
   * - `startingPlatform`: the deck edge with a starting platform on it.
   */
  export type Kind = "deckEdge" | "startingPlatform";

  /**
   * Pool-edge contact identifiers, in the model's local frame.
   *
   * Both kinds expose `top`, `deckFace`, `wall`, `edge`, `water`, and
   * `restLedge`. `startingPlatform` also exposes `platform`, `face`, and
   * `backstrokeGrip`. See {@link create} for their frames and uses.
   */
  export type Affordance =
    | "top"
    | "deckFace"
    | "wall"
    | "edge"
    | "water"
    | "restLedge"
    | "platform"
    | "face"
    | "backstrokeGrip";

  /**
   * The dimensions, metres unless stated:
   *
   * - `width`: the segment along `X`, one lane.
   * - `freeboard`: the deck above the water.
   * - `poolDepth`: the water's depth at the wall.
   * - `ledgeDepth`, `ledgeWidth`: the rest ledge's top below the water and its
   *   width out from the wall.
   * - `platformHeight`: the platform's top above the water, at its middle.
   * - `platformSize`: its top, square.
   * - `slope`: its top's fall toward the water, degrees.
   * - `steepness`, `fall`: what the compiler measures on the top, its angle from
   *   upright in degrees and how far its front lies below its back.
   * - `gripHeight`: the backstroke grip above the water, under the top's front.
   * - `deck`, `ledge`: the deck's depth behind the wall and the rest ledge's
   *   thickness.
   * - `grip`, `handRoom`: the backstroke bar's diameter and the room behind it for
   *   the fingers, before the pedestal.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "freeboard"
    | "poolDepth"
    | "ledgeDepth"
    | "ledgeWidth"
    | "platformHeight"
    | "platformSize"
    | "gripHeight"
    | "slope"
    | "steepness"
    | "fall"
    | "deck"
    | "ledge"
    | "grip"
    | "handRoom"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension the author states, inside the
   * rule's range or not. A `startingPlatform` needs its `gripHeight`, `grip` and
   * `handRoom`, which a `deckEdge` does not take. World Aquatics asks for
   * backstroke grips 0.3 to 0.6 m above the water (FR 2.7).
   */
  export interface IParams
    extends Partial<Record<Exclude<Dimension, "steepness" | "fall">, number>> {
    location?: IAutoMovieCompilerLocation;
    deck: number;
    ledge: number;
    mass: number;
    /** Which segment. */
    kind: Kind;

    /** Thickness of a starting platform's top, metres; an authored 0.04 when absent. */
    slab?: number;

    /** The model's id, unique in a scene; `poolEdge` when absent. */
    id?: string;
  }

  /**
   * Build a pool end-wall segment and its deck and water contacts.
   *
   * The deck lip is at the origin, `+X` spans the lane, and `+Z` points into
   * the pool. The deck extends behind the lip along `-Z`. The `water` surface
   * is `freeboard` metres below the lip and the floor is `poolDepth` below
   * that.
   *
   * `top` marks the lip. `edge` is the transverse ledge, with its normal up.
   * `deckFace` and `wall` are bounded surfaces on the same wall part. The deck
   * face points up and carries palm and foot contact during `edgeExit`. The
   * wall face points into the pool. `restLedge` marks the submerged ledge's
   * outer edge.
   *
   * A `startingPlatform` adds the sloping `platform` face, its `face` ledge,
   * and the horizontal `backstrokeGrip` bar. A separate ladder can be placed at
   * the wall.
   *
   * @param params Segment kind, optional scene ID and fixed dimensions.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePoolEdge.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePoolEdge.Affordance,
    AutoMovieArchetypePoolEdge.Dimension
  > {
    return createPoolEdgeArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    deckEdge: true,
    startingPlatform: true,
  });

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = POOL_EDGE_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = POOL_EDGE_BANDS;
}
