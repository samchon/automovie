import {
  AutoMovieArchetypeChessBoard, AutoMovieArchetypeChessPiece, AutoMovieArchetypeDie, AutoMovieArchetypePlayingCard,
  AutoMovieArchetypeTabletopSocialProps as Social,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanPlay as Play } from "../../../templates/performance/play/AutoMovieMotionHumanPlay";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, owns, point, region, siteAt, still, TOP, touches, UP, workCase, X } from "./workCase";

type Prop = IAutoMovieMotionPerformance.IProp;

const { at, fixture, inHand, loose, siteOf, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/gameFeatures.ts", line: 1, column: 1,
};

const RIGHT = { x: -1, y: 0, z: 0 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;

/** Pieces, dice and cards go where the hands take them, and lie there afterwards. None has been played yet. */
export function gameFeatures(): readonly IMotionFeatureCase[] {
  return [capture(), roll(), riffle(), overhand(), squareDeck(), playFromFan()];
}

function capture(): IMotionFeatureCase {
  return workCase({
    name: "game-chess-capture", props: board(), play: Play.boardGameMove(CAPTURE),
    promises: [
      actingOrder("capturedTaken", "capturedLifted", "capturedOver", "capturedPlaced", "pieceTaken", "pieceLifted", "pieceOver", "piecePlaced", "clock1"),
      // Each piece goes straight up before it goes across.
      goesTo("black", "base", "capturedTaken", "capturedLifted", UP, 0.079), goesTo("white", "base", "pieceTaken", "pieceLifted", UP, 0.079),
      { type: "travel", point: siteAt("white", "base"), from: actingEvent("pieceTaken"), to: actingEvent("pieceLifted"), measure: "floor", maximum: 0.002 },
      { type: "travel", point: siteAt("white", "base"), from: actingEvent("pieceOver"), to: actingEvent("piecePlaced"), measure: "floor", maximum: 0.002 },
      { type: "meet", a: siteAt("white", "base"), b: siteAt("board", "d3"), during: actingAt("piecePlaced", "end") },
      goesTo("black", "base", "capturedTaken", "capturedPlaced", RIGHT, 0.25),
      still("black", "base", "capturedPlaced", "end"),
      still("white", "base", "start", "pieceTaken"),
      { type: "apart", a: region("indexPadRight"), b: siteAt("clock", "leftButton"), during: actingAt("clock1"), maximum: 0.01 },
      touches("right", "clock", false, actingAt("end")),
    ],
  });
}

function roll(): IMotionFeatureCase {
  return workCase({
    name: "game-roll-die",
    props: [BENCH, inHand("die", AutoMovieArchetypeDie.create({ location: LOCATION, id: "die", mass: 0.005 }), "right", "grip")],
    play: Play.boardGameMove({ type: "dice", hand: "right", dice: [{ prop: "die", velocity: { x: 0.1, y: 0.2, z: 0.8 } }], ...Play.DICE }),
    promises: [
      actingOrder("shake", "shaken", "rolled", "followed"),
      owns("die", actingDuring("start", "shaken")), touches("right", "die", false, actingAt("followed")),
      goesTo("die", "base", "shaken", "rolled", DOWN, 0.08), goesTo("die", "base", "rolled", "followed", AHEAD, 0.1),
    ],
  });
}

function riffle(): IMotionFeatureCase {
  const { cut } = Play.SHUFFLES.riffle;
  return workCase({
    name: "game-riffle-shuffle", props: [BENCH, deck()],
    play: Play.shuffleAndFanCards({ type: "riffle", deck: "deck", ...Play.SHUFFLES.riffle }),
    promises: [
      actingOrder("taken", "cut1", "run1", "closed1", "cut2", "run2", "closed2"),
      gripsOn("left", "deck", "leftHalf", "taken", "closed2"), gripsOn("right", "deck", "rightHalf", "taken", "closed2"),
      ...[1, 2].flatMap((i) => [
        goesTo("deck", "rightHalf", i === 1 ? "taken" : "closed1", `cut${i}`, RIGHT, cut - 0.002),
        still("deck", "rightHalf", i === 1 ? "taken" : "closed1", `closed${i}`),
      ]),
      still("deck", "leftHalf", "start", "end"),
    ],
  });
}

function overhand(): IMotionFeatureCase {
  const { packets } = Play.SHUFFLES.overhand;
  return workCase({
    name: "game-overhand-shuffle", props: [{ ...deck(), held: { subject: "a", side: "left", site: "leftHalf" } }],
    play: Play.shuffleAndFanCards(OVERHAND),
    promises: [
      actingOrder(...packets.flatMap((_, i) => [`drawn${i + 1}`, `dropped${i + 1}`])),
      gripsOn("right", "deck", "rightHalf", "packetHeld", "packetLeft"), owns("deck", actingDuring("start", "end")),
      ...packets.map((metres, i): IMotionFeaturePromise => ({
        // The packet comes up off the rest of the deck by its own length.
        type: "past", point: siteAt("deck", "rightHalf"), of: siteAt("deck", "leftHalf"), along: UP, during: actingAt(`drawn${i + 1}`),
        minimum: metres - 0.005, maximum: metres + 0.005,
      })),
    ],
  });
}

function squareDeck(): IMotionFeatureCase {
  return workCase({
    name: "game-square-deck", props: [BENCH, deck()], play: Play.shuffleAndFanCards(SQUARED),
    promises: [
      actingOrder("taken", "turned", "tap1", "tap1Up", "tap2", "tap2Up", "laid"),
      goesTo("deck", "leftHalf", "turned", "tap1", DOWN, 0.039), goesTo("deck", "leftHalf", "tap1Up", "tap2", DOWN, 0.039),
      still("deck", "leftHalf", "tap1", "tap2"), still("deck", "topCard", "taken", "laid"),
      touches("left", "deck", true, actingAt("tap1", "tap2")), touches("right", "deck", true, actingAt("tap1", "tap2")),
      touches("left", "deck", false, actingAt("end")), touches("right", "deck", false, actingAt("end")),
    ],
  });
}

function playFromFan(): IMotionFeatureCase {
  return workCase({
    name: "game-play-from-fan", props: cards(), play: Play.shuffleAndFanCards(FAN),
    promises: [
      actingOrder("shown", "outerHeld", "fanned", "thinking", "cardTaken", "cardClear", "cardPlaced", "lowered"),
      owns("cards", actingDuring("start", "end")),
      goesTo("cards", "slot", "outerHeld", "fanned", undefined, 0.025),
      goesTo("card", "base", "cardTaken", "cardClear", UP, 0.05),
      // The other cards stay in the hand while one is drawn.
      { type: "travel", point: siteAt("cards", "pinch"), from: actingEvent("cardTaken"), to: actingEvent("cardClear"), maximum: 0.005 },
      still("card", "base", "cardPlaced", "end"), touches("right", "card", false, actingAt("end")),
      { type: "apart", a: siteAt("card", "base"), b: point(-0.1, TOP, 0.5), during: actingAt("cardPlaced"), maximum: 0.003 },
      { type: "aim", bone: "head", at: siteAt("cards", "slot"), during: actingAt("thinking"), maximum: 25 },
    ],
  });
}

/** The board lies before the player, whose own side has the rank 1. */
const BOARD = { square: 0.055, border: 0.02, thickness: 0.015, mass: 1.2 } as const;

function board(): readonly Prop[] {
  const piece = (id: string, side: "white" | "black", square: AutoMovieArchetypeChessBoard.Square): Prop => ({
    ...loose(id, AutoMovieArchetypeChessPiece.create({ location: LOCATION, id, kind: "pawn", side, mass: 0.025 }), at(0, 0, 0)),
    mounted: { prop: "board", point: square, offset: at(0, 0, 0) },
  });
  return [
    BENCH,
    fixture("board", AutoMovieArchetypeChessBoard.create({ location: LOCATION, id: "board", ...BOARD }), at(0, TOP, 0.645)),
    // It stands beside the board with its left button to the player.
    fixture("clock", Social.create({ location: LOCATION, id: "clock", kind: "chessClock", ...Social.REFERENCE.chessClock }), at(-0.33, TOP, 0.66, 90)),
    piece("white", "white", "e2"), piece("black", "black", "d3"),
  ];
}

/** The pawn on e2 takes the one on d3, and the same hand stops the clock. */
const CAPTURE = {
  type: "piece", hand: "right", piece: "white", from: siteOf("board", "e2"), to: siteOf("board", "d3"), lift: 0.08,
  captured: { piece: "black", aside: world(-0.3, TOP, 0.46) },
  clock: { prop: "clock", button: "leftButton", digit: "indexPad", travel: Social.REFERENCE.chessClock.buttonTravel, reach: 0.5, dwell: 0.12, gap: 0.1, withdraw: 0.6 },
  seconds: { reach: 0.6, lift: 0.3, carry: 0.4, withdraw: 0.4 },
} as const satisfies Play.IPieceMove;

function deck(): Prop {
  return loose("deck", Social.create({ location: LOCATION, id: "deck", kind: "cardDeck", ...Social.REFERENCE.cardDeck }), at(0, TOP, 0.45));
}

/** The deck on its short edge, metres of that edge over the table. */
const onEdge = (metres: number) => world(0, TOP + 0.5 * Social.REFERENCE.cardDeck.cardLength + metres, 0.45, -90, X);

/** Five cards in the left hand, the faces to the player, and a sixth one in the fan. */
function cards(): readonly Prop[] {
  return [
    BENCH,
    inHand("cards", Social.create({ location: LOCATION, id: "cards", kind: "cardHand", ...Social.REFERENCE.cardHand }), "left", "pinch"),
    {
      ...loose("card", AutoMovieArchetypePlayingCard.create({ location: LOCATION, id: "card", thickness: 0.0003, mass: 0.0018 }), at(0, 0, 0)),
      // Behind the outer card, its long edge along the fan's: the site looks out of the far edge.
      mounted: {
        prop: "cards", point: "slot", offset: { position: { x: 0.0006, y: -0.044, z: 0 }, rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } },
      },
    },
  ];
}

/** The fan before the breast, and a card drawn up out of it and laid down. */
const FAN = {
  type: "fan", cards: "cards", holds: "left", spread: 25,
  at: { out: 0.1, up: -0.45, ahead: 0.95, y: { x: 0, y: -1, z: -0.2 }, z: { x: -1, y: 0, z: 0 } },
  draw: {
    card: "card", clear: facing(-0.1, 1.35, 0.35, { x: 0, y: 0.3, z: 1 }, UP), onto: world(-0.1, TOP, 0.5),
    seconds: { reach: 0.5, draw: 0.5, play: 0.8, withdraw: 0.5 },
  },
  seconds: { raise: 0.7, reach: 0.5, spread: 0.5, leave: 0.4, think: 1.2, lower: 0.6 },
} as const satisfies Play.IFanCards;

const SQUARED = {
  type: "squareDeck", deck: "deck", apart: 0.02, rest: world(0, TOP, 0.45), above: onEdge(0.04), edge: onEdge(0), taps: 2,
  seconds: { reach: 0.7, turn: 0.5, tap: 0.15, withdraw: 0.6 },
} as const satisfies Play.ISquareDeck;

const OVERHAND = {
  type: "overhand", deck: "deck", hand: "right",
  // The deck stands on its long edge in the palm, and the packets come up out of it.
  at: { out: 0.2, up: -0.5, ahead: 0.85, y: { x: -1, y: 0, z: 0 }, z: { x: 0, y: 0, z: -1 } }, ...Play.SHUFFLES.overhand,
} as const satisfies Play.IOverhand;
