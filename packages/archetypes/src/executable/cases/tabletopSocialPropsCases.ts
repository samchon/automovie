import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import type { IArchetypeCase } from "./IArchetypeCase";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const { cardDeck, cardHand, singleCard, matchbox, matchStick, chessClock } =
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

const card = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 58, column: 3 },
    kind: "singleCard",
    ...singleCard,
    ...changes,
  });

/** An author's own cards, longer than a poker card. */
const TAROT = {
  cardWidth: 0.07,
  cardLength: 0.12,
  cardThickness: 0.0004,
  corner: 0.005,
  margin: 0.004,
} as const;

/** An author's own long box of six matches. */
const fireplaceBox = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 78, column: 3 },
    kind: "matchbox",
    matches: 6,
    width: 0.045,
    height: 0.02,
    length: 0.11,
    wall: 0.0015,
    play: 0.0005,
    strikeLength: 0.08,
    strikeThickness: 0.0003,
    trayTravel: 0.09,
    stickLength: 0.1,
    stickWidth: 0.003,
    headLength: 0.01,
    headDiameter: 0.005,
    mass: 0.02,
  });

/** An author's own small clock. */
const travelClock = (): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 99, column: 3 },
    kind: "chessClock",
    width: 0.12,
    height: 0.05,
    depth: 0.045,
    caseCorner: 0.004,
    displayRise: 0.001,
    displayWidth: 0.04,
    displayHeight: 0.02,
    buttonDiameter: 0.02,
    buttonRise: 0.008,
    buttonTravel: 0.005,
    mass: 0.12,
  });

const refuse = (
  create: () => IAutoMovieModelDeclaration,
  refused: string,
): IArchetypeCase => ({ create, refused });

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
  "tabletop-social-props-card-deck-of-long-cards": {
    create: () =>
      AutoMovieArchetypeTabletopSocialProps.create({
        location: { file: FILE, line: 262, column: 7 },
        kind: "cardDeck",
        ...TAROT,
        cards: 33,
        cut: 0.05,
        fanInset: 0.01,
        fanAngle: 80,
        mass: 0.1,
      }),
    state: { cut: 0.05 },
    promises: [
      spanPromise("z", "cardLength"),
      {
        name: "the upper seventeen cards lie over the lower sixteen",
        read: {
          type: "distance",
          from: { site: "leftHalf" },
          to: { site: "rightHalf" },
          along: "y",
        },
        equals: 16.5 * TAROT.cardThickness,
        within: 1e-9,
      },
      {
        name: "the white margin runs 4 mm wide round the printed back",
        read: {
          type: "distance",
          from: { parts: ["back0"], align: { x: "max" } },
          to: { parts: ["card0"], align: { x: "max" } },
          along: "x",
        },
        equals: TAROT.margin,
        within: 1e-9,
      },
    ],
  },
  "tabletop-social-props-card-hand-of-three-long-cards": {
    create: () =>
      AutoMovieArchetypeTabletopSocialProps.create({
        location: { file: FILE, line: 299, column: 7 },
        kind: "cardHand",
        ...TAROT,
        cards: 3,
        fanInset: 0.02,
        fanAngle: 40,
        mass: 0.009,
      }),
    state: { fan: 20 },
    promises: [
      travelPromise("fan"),
      {
        name: "the lowest card turns as far the other way",
        read: { type: "travel", joint: "card0" },
        equals: -20,
        within: 1e-9,
      },
      {
        name: "the middle card keeps its place",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["card1"] },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "tabletop-social-props-single-card": {
    create: () => card(),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "cardWidth"),
      spanPromise("z", "cardLength"),
      spanPromise("y", "cardThickness", ["card0"]),
      ...placedAt("base", { x: 0, y: 0, z: 0 }),
      ...placedAt("top", { x: 0, y: singleCard.cardThickness, z: 0 }),
      facingPromise("top", "y", 0),
      {
        name: "a card laid on its top lies a card's thickness higher",
        read: {
          type: "distance",
          from: { site: "pivot" },
          to: { site: "pivotTop" },
        },
        equals: { read: { type: "dimension", id: "cardThickness" } },
      },
    ],
  },
  "tabletop-social-props-single-long-card": {
    create: () => card({ ...TAROT, fanInset: 0.015 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "cardWidth"),
      spanPromise("z", "cardLength"),
      ...placedAt("pivot", { x: 0.035 - 0.015, y: 0, z: 0.015 - 0.06 }),
      ...placedAt("slot", { x: 0, y: 0.0002, z: 0.06 }),
    ],
  },
  "tabletop-social-props-card-of-a-loose-deck": {
    create: () =>
      AutoMovieArchetypeTabletopSocialProps.createDeckOfCards({
        location: { file: FILE, line: 367, column: 7 },
        cards: 3,
        ...singleCard,
      })[2]!,
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "cardWidth"),
      ...placedAt("top", { x: 0, y: singleCard.cardThickness, z: 0 }),
    ],
  },
  "tabletop-social-props-single-card-cut-dimension": refuse(
    () => card({ cut: cardDeck.cut }),
    OTHER_KIND_REASON,
  ),
  "tabletop-social-props-single-card-pivot-off-the-card": refuse(
    () => card({ fanInset: 0.04 }),
    "The fan's pivot lies on the card.",
  ),
  "tabletop-social-props-single-card-wide-margin": refuse(
    () => card({ margin: 0.03 }),
    "The printed back lies inside the card's margin.",
  ),
  "tabletop-social-props-card-deck-foreign-dimension": refuse(
    () => deck({ wall: matchbox.wall }),
    OTHER_KIND_REASON,
  ),
  "tabletop-social-props-card-deck-pivot-off-the-card": refuse(
    () => deck({ fanInset: 0.04 }),
    "The fan's pivot lies on the card.",
  ),
  "tabletop-social-props-card-deck-wide-card": refuse(
    () => deck({ cardWidth: 0.1 }),
    "A card is longer than it is wide.",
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
  "tabletop-social-props-long-matchbox-drawn": {
    create: () => fireplaceBox(),
    state: { tray: 0.09 },
    promises: [
      travelPromise("tray"),
      spanPromise("x", "width", ["sleeve"]),
      spanPromise("z", "strikeLength", ["strikeStrip"]),
      {
        name: "the tray stands out by its travel",
        read: {
          type: "distance",
          from: { parts: ["sleeve"], align: { z: "max" } },
          to: { parts: ["trayFront"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.09,
        within: 1e-9,
      },
      {
        name: "the tray slides half a millimetre free of the sleeve",
        read: {
          type: "distance",
          from: { parts: ["trayBody"], align: { x: "max" } },
          to: { parts: ["sleeve"], align: { x: "max" } },
          along: "x",
        },
        equals: 0.0015 + 0.0005,
        within: 1e-9,
      },
      {
        name: "six matches lie clear of one another",
        read: { type: "gap", from: ["matchHead4"], to: ["matchHead5"] },
        least: 5e-5,
      },
    ],
  },
  "tabletop-social-props-matchbox-foreign-dimension": refuse(
    () => box({ cardWidth: cardDeck.cardWidth }),
    OTHER_KIND_REASON,
  ),
  "tabletop-social-props-matchbox-long-match": refuse(
    () => box({ stickLength: 0.052 }),
    "The matches lie inside the tray's ends.",
  ),
  "tabletop-social-props-matchbox-low-box": refuse(
    () => box({ height: 0.006 }),
    "The match heads fit under the sleeve.",
  ),
  "tabletop-social-props-matchbox-narrow-box": refuse(
    () => box({ width: 0.03 }),
    "The match heads fit side by side in the tray.",
  ),
  "tabletop-social-props-matchbox-long-head": refuse(
    () => box({ headLength: 0.03 }),
    "The fingers hold more stick than there is head.",
  ),
  "tabletop-social-props-matchbox-thick-stick": refuse(
    () => box({ stickWidth: 0.004 }),
    "The head is dipped round the end of the stick.",
  ),
  "tabletop-social-props-matchbox-tray-falls-out": refuse(
    () => box({ trayTravel: 0.06 }),
    "The tray stays in the sleeve when drawn.",
  ),
  "tabletop-social-props-matchbox-strip-past-the-sleeve": refuse(
    () => box({ strikeLength: 0.06 }),
    "The striking strips lie on the sleeve.",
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
  "tabletop-social-props-long-match-stick": {
    create: () =>
      match({
        stickLength: 0.28,
        stickWidth: 0.004,
        headLength: 0.012,
        headDiameter: 0.006,
        mass: 0.002,
      }),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "stickLength"),
      ...placedAt("head", { x: 0, z: 0.14 }),
    ],
  },
  "tabletop-social-props-match-stick-foreign-dimension": refuse(
    () => match({ trayTravel: matchbox.trayTravel }),
    OTHER_KIND_REASON,
  ),
  "tabletop-social-props-match-stick-long-head": refuse(
    () => match({ headLength: 0.03 }),
    "The fingers hold more stick than there is head.",
  ),
  "tabletop-social-props-match-stick-thick-stick": refuse(
    () => match({ stickWidth: 0.004 }),
    "The head is dipped round the end of the stick.",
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
  "tabletop-social-props-small-chess-clock-pressed": {
    create: () => travelClock(),
    state: { rightButton: 0.005 },
    promises: [
      travelPromise("rightButton"),
      spanPromise("x", "width", ["body"]),
      spanPromise("y", "height", ["body"]),
      {
        name: "the displays stand a millimetre out of the front",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { z: "max" } },
          to: { parts: ["displayLeft"], align: { z: "max" } },
          along: "z",
        },
        equals: 0.001,
        within: 1e-9,
      },
      {
        name: "the pressed button still stands 3 mm out of the case",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["buttonRight"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.003,
        within: 1e-9,
      },
    ],
  },
  "tabletop-social-props-chess-clock-foreign-dimension": refuse(
    () => clock({ wall: matchbox.wall }),
    OTHER_KIND_REASON,
  ),
  "tabletop-social-props-chess-clock-tall-display": refuse(
    () => clock({ displayHeight: 0.075, width: 0.4, displayWidth: 0.15 }),
    "The displays fit on the front.",
  ),
  "tabletop-social-props-chess-clock-wide-display": refuse(
    () => clock({ displayWidth: 0.095 }),
    "The two displays stand apart on the front.",
  ),
  "tabletop-social-props-chess-clock-narrow-display": refuse(
    () => clock({ displayWidth: 0.04 }),
    "The reading fits across its display.",
  ),
  "tabletop-social-props-chess-clock-wide-button": refuse(
    () => clock({ buttonDiameter: 0.09, depth: 0.1 }),
    "The two buttons stand apart on the top.",
  ),
  "tabletop-social-props-chess-clock-shallow-case": refuse(
    () => clock({ depth: 0.03 }),
    "The buttons fit across the top.",
  ),
  "tabletop-social-props-chess-clock-deep-press": refuse(
    () => clock({ buttonTravel: 0.02 }),
    "A pressed button does not sink below the case top.",
  ),
};
