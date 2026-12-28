import type { IAutoMovieModelCoupling } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { cardPieces } from "./cardPieces";

type Measure = IObjectPart.Measure;

/**
 * Cards in one stack that open into a fan about an upright line, each by its share of the turn of
 * the top one.
 *
 * A card whose share is 0 keeps still and has no control. Each other one below the top has the
 * control `card` with its number, counted from the lowest.
 *
 * @param size The sizes of a card, metres.
 * @param fan The name of the top card's turn, how far it goes, degrees, where its line stands and
 *   the share of a card by its number.
 * @param cards How many there are.
 * @param colors What differs from the authored colors.
 * @param rides What carries a card, by its number, as a cut deck carries its upper half.
 */
export function fannedCards(
  size: Parameters<typeof cardPieces>[0],
  fan: {
    readonly name: string;
    readonly turn: Measure;
    readonly at: readonly [Measure, Measure];
    readonly share: (card: number) => number;
  },
  cards: number,
  colors: AutoMovieArchetypeTabletopSocialProps.IColored["colors"],
  rides: (card: number) => string | undefined = () => undefined,
): {
  readonly pieces: Readonly<Record<string, IObjectPart.IPiece>>;
  readonly moves: Readonly<Record<string, IObjectPart.IMove>>;
  readonly couplings: readonly IAutoMovieModelCoupling[];
} {
  const top: number = cards - 1;
  const [x, z] = fan.at;
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  for (let card = 0; card < cards; ++card) {
    const level: Measure = scaled<string>(card, size.cardThickness);
    const share: number = fan.share(card);
    const carrier: string | undefined = rides(card);
    const name: string = card === top ? fan.name : `card${card}`;
    Object.assign(
      pieces,
      cardPieces(size, card, colors, level, share === 0 ? carrier : name),
    );
    if (share === 0) continue;
    const far: Measure = scaled<string>(share, fan.turn);
    moves[name] = {
      type: "hinge",
      range: share < 0 ? [far, 0] : [0, far],
      at: [x, level, z],
      ...(carrier !== undefined ? { on: carrier } : {}),
      ...(card === top ? {} : { drive: "follower" }),
    };
    if (card !== top)
      couplings.push({
        type: "sum",
        id: `${name}Follows`,
        terms: [
          { coordinate: { of: name }, factor: 1 },
          { coordinate: { of: fan.name }, factor: -share },
        ],
        range: { least: 0, most: 0 },
      });
  }
  return { pieces, moves, couplings };
}
