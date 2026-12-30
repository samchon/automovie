import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PLAYING_CARD_COLORS } from "../../../internal/handheld-accessories/PLAYING_CARD_COLORS";
import { PLAYING_CARD_DRESS } from "../../../internal/handheld-accessories/PLAYING_CARD_DRESS";
import type { TabletopStackContact } from "../../../internal/handheld-accessories/TabletopStackContact";
import { createPlayingCardArchetype } from "../../../internal/handheld-accessories/createPlayingCardArchetype";
import { declarePlayingCardPart } from "../../../internal/table-prop-parts/declarePlayingCardPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a flat playing card with a printed back and centered stacking sockets. */
export namespace AutoMovieArchetypePlayingCard {
  /**
   * Build one face-down paper card in the XZ plane with its long edge along Z.
   *
   * The card is 0.0635 by 0.0889 metres unless `width` and `length` state
   * another. Its red back faces up and the ace of its `suit` down. Its upper
   * precision pinch uses the card's thickness.
   *
   * Use `detail: "high"` to show a stiff card's round corners. One that bends stays as it is.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypePlayingCard.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlayingCard.Affordance,
    AutoMovieArchetypePlayingCard.Dimension
  > {
    const { detail, ...card } = params;
    return dressModel(
      createPlayingCardArchetype(card),
      detail,
      PLAYING_CARD_DRESS,
    );
  }

  /**
   * The card as a composable part, a poker card where the author states no other.
   *
   * It lies as {@link create} lays it. A measured sheet hangs from the grip. Fingers take
   * it by the middle of its short edge toward `+Z`, and its port `top` carries the next card.
   * Another card weighs by its coated stock unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePlayingCardPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the poker card, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Measured fabric of the card stock. Omit for a rigid panel. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The suit whose ace the card is; hearts when absent. */
    readonly suit?: Suit;

    /** Mass of the card, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS} and the suit's own, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The affordance ids. The card lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the card's thickness, its `+Y` up; any turn about
   *   it is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another card's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another card stacks on.
   */
  export type Affordance = TabletopStackContact;

  /**
   * Width along X, length along Z and thickness along Y in metres, the white
   * `border` round the printed back and the height of the suit's `pip`. Mass is
   * in kilograms.
   */
  export type Dimension =
    | "border"
    | "length"
    | "mass"
    | "pip"
    | "thickness"
    | "width";

  /** The suit whose ace the card is. */
  export type Suit = "hearts" | "diamonds" | "clubs" | "spades";

  /** What of a card has a colour of its own. */
  export type Colored = keyof typeof PLAYING_CARD_COLORS | "suit";

  /** The authored colours, as `#rrggbb`; a suit is red or black by itself. */
  export const COLORS: Readonly<Record<Exclude<Colored, "suit">, string>> = PLAYING_CARD_COLORS;

  /** Measurements and source for the card. */
  export interface IParams
    extends
      Pick<ICard, "mass" | "thickness">,
      Partial<Pick<ICard, "width" | "length" | "border" | "pip">>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `playingCard`. */
    id?: string;
    /**
     * The suit on the card's face.
     *
     * @default "hearts"
     */
    suit?: Suit;
    /** What was measured of the stock's bending; absent, the card is stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    /** What differs from {@link COLORS} and the suit's own, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Metric playing-card measurements. */
  export interface ICard {
    /** Short-side width along X in metres, 0.0635 unless stated. */
    width: number;

    /** Long-side length along Z in metres, 0.0889 unless stated. */
    length: number;

    /** White border round the printed back in metres; a share of the width unless stated. */
    border: number;

    /** Height of the suit's sign in metres; a share of the width unless stated. */
    pip: number;

    /** Stock thickness in metres. */
    thickness: number;

    /** Mass in kilograms. */
    mass: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    suit: kindsOf<Suit>({
      hearts: true,
      diamonds: true,
      clubs: true,
      spades: true,
    }),
  } as const;

  /**
   * Reference stock thickness and mass in metres and kilograms, for display and
   * for callers without a measured playing card.
   */
  export const REFERENCE: Readonly<Pick<ICard, "thickness" | "mass">> = {
    thickness: 0.0003,
    mass: 0.0018,
  };
}
