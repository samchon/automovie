import type { IAutoMovieCountedGroup } from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { cardPieces } from "./cardPieces";

type Measure = IObjectPart.Measure;

/**
 * Cards in one stack that open into a fan about an upright line, each by its share of the turn of
 * the top one.
 *
 * A card without a share keeps still and has no control. Each other one below the top has the
 * control `card` with its number, counted from the lowest.
 *
 * @param size The sizes of a card, metres.
 * @param fan The top card's turn, pivot and spread. A cut deck fans from the bottom card,
 *   while a hand opens both ways about the middle.
 * @param count The stated card count and its limits.
 * @param colors What differs from the authored colors.
 * @param stack The grips and any cut shared by the stack.
 */
export function fannedCards(
  size: Parameters<typeof cardPieces>[0],
  fan: {
    readonly name: "fan" | "fanPivot";
    readonly turn: Measure;
    readonly at: readonly [Measure, Measure];
  },
  count: IAutoMovieCountedGroup.ICount,
  colors: AutoMovieArchetypeTabletopSocialProps.IColored["colors"],
  stack: Pick<IObjectPart, "sites" | "moves">,
): IObjectPart.IGroup {
  const [x, z] = fan.at;
  const deck = fan.name === "fanPivot";
  const top = difference<never>(count.value, 1);
  const card = (
    number: IAutoMovieCountedGroup.Index,
    ratio?: Measure,
    reverse = false,
    carrier?: string,
  ): IObjectPart.IGroupBody => {
    const level = scaled<string>({ dimension: number }, size.cardThickness);
    const leader = number === "{stack.last}";
    const name = leader ? fan.name : `card${number}`;
    const pieces = cardPieces(size, number, colors, level, ratio === undefined ? carrier : name);
    if (ratio === undefined) return { pieces };
    const travel = scaled<string>(ratio, fan.turn);
    return {
      pieces,
      moves: {
        [name]: {
          type: "hinge",
          range: reverse ? [travel, 0] : [0, travel],
          at: [x, level, z],
          ...(carrier && { on: carrier }),
          ...(leader ? {} : { drive: "follower" }),
        },
      },
      ...(!leader && {
        rig: {
          couplings: [{
            type: "sum",
            id: `${name}Follows`,
            terms: [
              { coordinate: { of: name }, factor: 1 },
              { coordinate: { of: fan.name }, factor: scaled<string>(-1, ratio) },
            ],
            range: { least: 0, most: 0 },
          }],
        },
      }),
    };
  };
  const share = quotient<string>({ dimension: "{card}" }, top);
  const ratio = deck ? share : difference<string>(scaled<string>(2, share), 1);
  const upper = card("{card}", ratio, false, deck ? "cut" : undefined);
  const bottom = card("{stack.first}", deck ? undefined : -1, !deck);
  return {
    index: "stack",
    count,
    atFirst: {
      ...bottom,
      moves: { ...bottom.moves, ...stack.moves },
      sites: stack.sites,
      groups: [{
        index: "card",
        count,
        first: 1,
        extra: -2,
        firstHalf: card("{card}", ratio, !deck),
        atMiddle: deck ? upper : card("{card}"),
        lastHalf: upper,
      }],
    },
    atLast: card("{stack.last}", 1, false, deck ? "cut" : undefined),
  };
}
