import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { cardDeck, cardHand, matchbox, matchStick, chessClock } =
  AutoMovieArchetypeTabletopSocialProps.REFERENCE;
const FILE = "src/executable/cases/tabletopSocialPropsCases.ts";
const TOP = cardDeck.cards - 1;
const LOWER = Math.floor(cardDeck.cards / 2);

type Changes = Partial<
  Record<AutoMovieArchetypeTabletopSocialProps.Dimension, number>
>;

const deck = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 22, column: 3 },
    kind: "cardDeck",
    ...cardDeck,
    ...changes,
  });

const box = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 30, column: 3 },
    kind: "matchbox",
    ...matchbox,
    ...changes,
  });

const match = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 38, column: 3 },
    kind: "matchStick",
    ...matchStick,
    ...changes,
  });

const clock = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 46, column: 3 },
    kind: "chessClock",
    ...chessClock,
    ...changes,
  });

const refuse = (create: () => IAutoMovieModelDeclaration): IArchetypeCase => ({
  create,
  refused: true,
});

/** What players need of the deck, the matchbox, the match and the clock. */
export const tabletopSocialPropsCases: Readonly<
  Record<string, IArchetypeCase>
> = {
  "tabletop-social-props-card-deck-rest": {
    create: () => deck(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "cardWidth"),
      spanPromise("z", "cardLength"),
      facingPromise("topCard", "y", 0),
      liesOn("card1", "card0"),
      {
        name: "the top card lies on the whole stack",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "topCard" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "cardThickness" },
          times: cardDeck.cards,
        },
      },
      {
        name: "the upper half is stacked on the lower one",
        read: {
          type: "distance",
          from: { site: "leftHalf" },
          to: { site: "rightHalf" },
        },
        equals: {
          read: { type: "dimension", id: "cardThickness" },
          times: 0.5 * cardDeck.cards,
        },
      },
    ],
  },
  "tabletop-social-props-card-hand-fanned": {
    create: () =>
      AutoMovieArchetypeTabletopSocialProps.create({
        location: { file: FILE, line: 99, column: 7 },
        kind: "cardHand",
        ...cardHand,
      }),
    state: { fan: cardHand.fanAngle / 2 },
    promises: [
      travelPromise("fan"),
      {
        name: "the outer cards open evenly to both sides of the holding fingers",
        read: {
          type: "distance",
          from: { site: "pinch" },
          to: { parts: ["card0"] },
          along: "x",
        },
        equals: {
          read: {
            type: "distance",
            from: { site: "pinch" },
            to: { parts: [`card${cardHand.cards - 1}`] },
            along: "x",
          },
          times: -1,
        },
      },
    ],
  },
  "tabletop-social-props-card-deck-cut": {
    create: () => deck(),
    state: { cut: cardDeck.cut },
    promises: [
      travelPromise("cut"),
      {
        name: "the upper half slides off the lower one",
        read: {
          type: "distance",
          from: { site: "leftHalf" },
          to: { site: "rightHalf" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "cut" }, times: -1 },
      },
      {
        name: "every upper card slides with it",
        read: {
          type: "distance",
          from: { parts: [`card${LOWER}`], align: { x: "min" } },
          to: { parts: [`card${TOP}`], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
      },
      {
        name: "the lower half stays",
        read: {
          type: "distance",
          from: { parts: ["card0"], align: { x: "min" } },
          to: { parts: [`card${LOWER - 1}`], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
      },
    ],
  },
  "tabletop-social-props-card-deck-fanned": {
    create: () => deck(),
    state: { fanPivot: cardDeck.fanAngle },
    promises: [
      travelPromise("fanPivot"),
      {
        name: "the fan leaves the upper packet's place over the lower one's",
        read: {
          type: "distance",
          from: { site: "leftHalf" },
          to: { site: "rightHalf" },
          along: "x",
        },
        equals: 0,
      },
      {
        name: "the second card turns by its share of the fan",
        read: { type: "travel", joint: "card1" },
        equals: cardDeck.fanAngle / TOP,
      },
      {
        name: "the top card's long edge turns by the whole fan",
        read: { type: "angle", from: { site: "topCard", axis: "z" }, to: "z" },
        equals: { read: { type: "dimension", id: "fanAngle" } },
        within: 1e-6,
      },
      facingPromise("topCard", "y", 0),
    ],
  },
  "tabletop-social-props-card-deck-foreign-dimension": refuse(() =>
    deck({ wall: matchbox.wall }),
  ),
  "tabletop-social-props-card-deck-pivot-off-the-card": refuse(() =>
    deck({ fanInset: 0.04 }),
  ),
  "tabletop-social-props-card-deck-wide-card": refuse(() =>
    deck({ cardWidth: 0.1 }),
  ),
  "tabletop-social-props-matchbox-closed": {
    create: () => box(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["sleeve"]),
      spanPromise("y", "height", ["sleeve"]),
      spanPromise("z", "length", ["sleeve"]),
      spanPromise("z", "length", ["trayBody", "trayFront", "trayBack"]),
      facingPromise("strikeStrip", "x", 0),
      facingPromise("trayPush", "z", 180),
      {
        name: "the closed tray's end is flush with the sleeve",
        read: {
          type: "distance",
          from: { site: "sleeve" },
          to: { site: "trayPush" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" }, times: -0.5 },
      },
      {
        name: "the matches lie clear of one another",
        read: { type: "gap", from: ["matchHead0"], to: ["matchHead1"] },
        least: 5e-5,
      },
    ],
  },
  "tabletop-social-props-matchbox-drawn": {
    create: () => box(),
    state: { tray: matchbox.trayTravel },
    promises: [
      travelPromise("tray"),
      {
        name: "the tray stands out by its travel",
        read: {
          type: "distance",
          from: { parts: ["sleeve"], align: { z: "max" } },
          to: { parts: ["trayFront"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "trayTravel" } },
      },
      {
        name: "the match heads come out into the light",
        read: {
          type: "distance",
          from: { parts: ["sleeve"], align: { z: "max" } },
          to: { parts: ["matchHead0"], align: { z: "min" } },
          along: "z",
        },
        least: 0.01,
      },
      {
        name: "the matches ride the tray",
        read: {
          type: "distance",
          from: { parts: ["trayFront"], align: { z: "min" } },
          to: { parts: ["matchHead0"], align: { z: "max" } },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "stickLength" },
          times: 0.5,
          plus: {
            read: { type: "dimension", id: "length" },
            times: -0.5,
            plus: { read: { type: "dimension", id: "wall" } },
          },
        },
      },
    ],
  },
  "tabletop-social-props-matchbox-foreign-dimension": refuse(() =>
    box({ cardWidth: cardDeck.cardWidth }),
  ),
  "tabletop-social-props-matchbox-long-match": refuse(() =>
    box({ stickLength: 0.052 }),
  ),
  "tabletop-social-props-matchbox-low-box": refuse(() =>
    box({ height: 0.006 }),
  ),
  "tabletop-social-props-matchbox-narrow-box": refuse(() =>
    box({ width: 0.03 }),
  ),
  "tabletop-social-props-matchbox-long-head": refuse(() =>
    box({ headLength: 0.03 }),
  ),
  "tabletop-social-props-matchbox-thick-stick": refuse(() =>
    box({ stickWidth: 0.004 }),
  ),
  "tabletop-social-props-matchbox-tray-falls-out": refuse(() =>
    box({ trayTravel: 0.06 }),
  ),
  "tabletop-social-props-match-stick-rest": {
    create: () => match(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "stickLength"),
      facingPromise("head", "z", 0),
      {
        name: "the head sits on the stick's end",
        read: {
          type: "distance",
          from: { parts: ["stick"], align: { z: "max" } },
          to: { site: "head" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "headLength" } },
      },
      {
        name: "the fingers stay clear of the head",
        read: {
          type: "distance",
          from: { site: "grip" },
          to: { parts: ["head"], align: { z: "min" } },
          along: "z",
        },
        least: { read: { type: "size", site: "grip", of: "length" } },
      },
    ],
  },
  "tabletop-social-props-match-stick-foreign-dimension": refuse(() =>
    match({ trayTravel: matchbox.trayTravel }),
  ),
  "tabletop-social-props-match-stick-long-head": refuse(() =>
    match({ headLength: 0.03 }),
  ),
  "tabletop-social-props-match-stick-thick-stick": refuse(() =>
    match({ stickWidth: 0.004 }),
  ),
  "tabletop-social-props-chess-clock-rest": {
    create: () => clock(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["body"]),
      spanPromise("y", "height", ["body"]),
      liesOn("buttonLeft", "body"),
      liesOn("buttonRight", "body"),
      facingPromise("leftButton", "y", 0),
      facingPromise("rightButton", "y", 0),
      {
        name: "a finger meets the released button at its top",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { site: "leftButton" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "buttonRise" } },
      },
    ],
  },
  "tabletop-social-props-chess-clock-pressed": {
    create: () => clock(),
    state: { leftButton: chessClock.buttonTravel },
    promises: [
      travelPromise("leftButton"),
      {
        name: "the pressed button sinks by its travel",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["buttonLeft"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "buttonRise" },
          plus: { read: { type: "dimension", id: "buttonTravel" }, times: -1 },
        },
      },
      {
        name: "the other button stays up",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["buttonRight"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "buttonRise" } },
      },
    ],
  },
  "tabletop-social-props-chess-clock-foreign-dimension": refuse(() =>
    clock({ wall: matchbox.wall }),
  ),
  "tabletop-social-props-chess-clock-tall-display": refuse(() =>
    clock({ displayHeight: 0.075, width: 0.4, displayWidth: 0.15 }),
  ),
  "tabletop-social-props-chess-clock-wide-display": refuse(() =>
    clock({ displayWidth: 0.095 }),
  ),
  "tabletop-social-props-chess-clock-narrow-display": refuse(() =>
    clock({ displayWidth: 0.04 }),
  ),
  "tabletop-social-props-chess-clock-wide-button": refuse(() =>
    clock({ buttonDiameter: 0.09, depth: 0.1 }),
  ),
  "tabletop-social-props-chess-clock-shallow-case": refuse(() =>
    clock({ depth: 0.03 }),
  ),
  "tabletop-social-props-chess-clock-deep-press": refuse(() =>
    clock({ buttonTravel: 0.02 }),
  ),
};
