import { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REF = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
const FILE = "src/executable/cases/tabletopSocialPropsCases.ts";

/** What players need of the deck, the matchbox and the clock. */
export const tabletopSocialPropsCases: Readonly<
  Record<string, IArchetypeCase>
> = {
  "tabletop-social-props-card-deck-rest": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 14, column: 19 }, kind: "cardDeck", ...REF.cardDeck }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "cardWidth", ["leftHalf"]),
      spanPromise("z", "cardLength", ["leftHalf"]),
      {
        name: "the top card lies on the whole stack",
        read: { type: "distance", from: { at: {} }, to: { site: "topCard" }, along: "y" },
        equals: { read: { type: "dimension", id: "deckThickness" } },
      },
      {
        name: "the two halves are stacked",
        read: { type: "distance", from: { site: "leftHalf" }, to: { site: "rightHalf" }, along: "x" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "tabletop-social-props-card-deck-cut": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 33, column: 19 }, kind: "cardDeck", ...REF.cardDeck }),
    state: { cut: REF.cardDeck.cut },
    promises: [
      {
        name: "the upper half slides to the right",
        read: { type: "distance", from: { site: "leftHalf" }, to: { site: "rightHalf" }, along: "x" },
        equals: { read: { type: "dimension", id: "cut" }, times: -1 },
      },
    ],
  },
  "tabletop-social-props-card-deck-thick-card": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 44, column: 19 }, kind: "cardDeck", ...REF.cardDeck, cardThickness: 0.01 }),
    refused: true,
  },
  "tabletop-social-props-matchbox-closed": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 48, column: 19 }, kind: "matchbox", ...REF.matchbox }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["sleeve"]),
      spanPromise("z", "length", ["sleeve"]),
      {
        name: "the closed drawer's front is flush with the sleeve",
        read: { type: "distance", from: { site: "sleeve" }, to: { site: "tray" }, along: "z" },
        equals: { read: { type: "dimension", id: "length" }, times: 0.5 },
      },
    ],
  },
  "tabletop-social-props-matchbox-drawn": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 61, column: 19 }, kind: "matchbox", ...REF.matchbox }),
    state: { drawer: REF.matchbox.trayTravel },
    promises: [
      {
        name: "the drawer stands out by its travel",
        read: { type: "distance", from: { site: "sleeve" }, to: { site: "tray" }, along: "z" },
        equals: {
          read: { type: "dimension", id: "length" },
          times: 0.5,
          plus: { read: { type: "dimension", id: "trayTravel" } },
        },
      },
    ],
  },
  "tabletop-social-props-matchbox-long-match": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 76, column: 19 }, kind: "matchbox", ...REF.matchbox, stickLength: 0.06 }),
    refused: true,
  },
  "tabletop-social-props-chess-clock-rest": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 80, column: 19 }, kind: "chessClock", ...REF.chessClock }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width", ["body"]),
      {
        name: "the released buttons stand proud of the case",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["buttonLeft"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "buttonRise" } },
      },
    ],
  },
  "tabletop-social-props-chess-clock-pressed": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 97, column: 19 }, kind: "chessClock", ...REF.chessClock }),
    state: { leftButton: REF.chessClock.buttonTravel },
    promises: [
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
  "tabletop-social-props-chess-clock-deep-press": {
    create: () => AutoMovieArchetypeTabletopSocialProps.create({ location: { file: FILE, line: 126, column: 19 }, kind: "chessClock", ...REF.chessClock, buttonTravel: 0.02 }),
    refused: true,
  },
};
