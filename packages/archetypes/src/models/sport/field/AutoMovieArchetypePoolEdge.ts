import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declarePoolEdgePart } from "../../../internal/sport-parts/declarePoolEdgePart";
import { COURT_DRESSES } from "../../../internal/field-and-court/COURT_DRESSES";
import{ POOL_EDGE_BANDS } from "../../../internal/field-and-court/POOL_EDGE_BANDS";
import { POOL_EDGE_UNITS } from "../../../internal/field-and-court/POOL_EDGE_UNITS";
import { createPoolEdgeArchetype } from "../../../internal/field-and-court/createPoolEdgeArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The edge of a swimming pool: its deck and wall, or a starting block to dive from. */
export namespace AutoMovieArchetypePoolEdge {
  /**
   * Pool-edge contact identifiers, in the model's local frame.
   *
   * Every edge has `top`, `deckFace`, `wall`, `edge`, `water` and `restEdge`. One
   * with a starting platform also has `platform`, `face` and `backstrokeGrip`. See
   * {@link create} for their frames and uses.
   */
  export type Affordance =
    | "top"
    | "deckFace"
    | "wall"
    | "edge"
    | "water"
    | "restEdge"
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
   * - `slab`: its top's thickness; an estimated 0.04 when absent.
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
    | "slab"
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
   * The parameters: whether a starting platform stands on the edge, and any free
   * dimension the author states, inside the rule's range or not. A platform needs its
   * `gripHeight`, `grip` and `handRoom`, which an edge without one does not take.
   * World Aquatics asks for backstroke grips 0.3 to 0.6 m above the water (FR 2.7).
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "steepness" | "fall">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "wall" | "pedestal" | "platform" | "grip",
      string
    >>>;
    deck: number;
    ledge: number;
    mass: number;
    /** Whether a starting platform stands on the edge; none when absent. */
    platform?: boolean;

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
   * wall face points into the pool. `restEdge` marks the submerged ledge's
   * outer edge.
   *
   * A starting platform adds the sloping `platform` face, its `face` ledge,
   * and the horizontal `backstrokeGrip` bar. A separate ladder can be placed at
   * the wall.
   *
   * Use `detail: "high"` for the ribbed top of the starting platform.
   *
   * @param params The platform, optional scene ID and fixed dimensions.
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
    const { detail, ...edge } = params;
    return dressModel(
      createPoolEdgeArchetype(edge, seed),
      detail,
      COURT_DRESSES.poolEdge,
    );
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = POOL_EDGE_UNITS;

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
    ...POOL_EDGE_BANDS.wall,
    ...POOL_EDGE_BANDS.platform,
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = { deck: 1, ledge: 0.1, mass: 3050 } as const;

  /** A swimming pool edge (with optional starting platform) as one part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "steepness" | "fall" | "mass">, PartMeasure>>
    > {
    readonly massKg?: PartMeasure;
    readonly platform?: boolean;
    readonly colors?: Readonly<Partial<Record<"wall" | "pedestal" | "platform" | "grip", string>>>;
  }

  /**
   * Declare a pool end-wall segment with deck, submerged rest ledge and optional starting block.
   *
   * Exposes `top`, `deckFace`, `wall`, `edge`, `water`, `restEdge` and optional platform sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePoolEdgePart(params);
  }
}
