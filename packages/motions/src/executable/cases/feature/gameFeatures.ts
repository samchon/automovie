import {
  AutoMovieArchetypeChessBoard, AutoMovieArchetypeChessPiece, AutoMovieArchetypeDie, AutoMovieArchetypePlayingCard,
  AutoMovieArchetypeTabletopSocialProps as Social,
} from "@automovie/archetypes";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanPlay as Play } from "../../../templates/performance/play/AutoMovieMotionHumanPlay";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, owns, point, region, siteAt, still, TOP, touches, UP, workCase, X } from "./workCase";

type Prop = IAutoMovieMotionPerformance.IProp;

const { at, fixture, inHand, loose, siteOf, world } = socialActCase;

const LOCATION = here();

const RIGHT = { x: -1, y: 0, z: 0 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;

/** Pieces, dice and cards go where the hands take them, and lie there afterwards. None has been played yet. */
export function gameFeatures(): readonly IMotionFeatureCase[] {
  return [capture(), roll(), riffle(), overhand(), squareDeck(), playFromFan()];
}

function capture(): IMotionFeatureCase {
  return workCase({
    name: "game-chess-capture", props: board(), play: Play.movePiece(CAPTURE),
    promises: [
      actingOrder("capturedTaken", "capturedLifted", "capturedOver", "capturedPlaced", "pieceTaken", "pieceLifted", "pieceOver", "piecePlaced", "clock1"),
      // Each piece goes straight up before it goes across.
      goesTo("black", "base", "capturedTaken", "capturedLifted", UP, 0.079), goesTo("white", "base", "pieceTaken", "pieceLifted", UP, 0.079),
      { type: "travel", point: siteAt("white", "base"), from: actingEvent("pieceTaken"), to: actingEvent("pieceLifted"), measure: "floor", maximum: 0.002 },
      { type: "travel", point: siteAt("white", "base"), from: actingEvent("pieceOver"), to: actingEvent("piecePlaced"), measure: "floor", maximum: 0.002 },
      { type: "meet", a: siteAt("white", "base"), b: siteAt("board", "d3"), during: actingAt("piecePlaced", "end") },
      goesTo("black", "base", "capturedTaken", "capturedPlaced", RIGHT, 0.25),
      still("black", "base", "capturedPlaced", "end"),
      // The foot of the carried piece passes over the head of the one beside its way, which stands a good third higher than its grip.
      { type: "past", point: siteAt("white", "base"), of: siteAt("between", "grip"), along: UP, during: actingDuring("pieceLifted", "pieceOver"), minimum: 0.03 },
      still("white", "base", "start", "pieceTaken"),
      { type: "apart", a: region("indexPadRight"), b: siteAt("clock", "leftButton"), during: actingAt("clock1"), maximum: 0.01 },
      touches("right", "clock", false, actingAt("end")), eyesOn("board", "d3", actingAt("pieceTaken", "pieceOver")),
    ],
  });
}

function roll(): IMotionFeatureCase {
  return workCase({
    name: "game-roll-dice", props: dice(), play: Play.rollDice(ROLL),
    promises: [
      actingOrder("shake", "shaken", "rolled", "followed"),
      // The closed hand goes down and up again once for each shake.
      ...[1, 2, 3].map((i): IMotionFeaturePromise => goesTo("die", "base", "shake", `rattle${i}`, DOWN, 0.02)),
      ...["die", "other"].flatMap((prop) => [
        owns(prop, actingDuring("start", "shaken")), touches("right", prop, false, actingAt("followed")),
        goesTo(prop, "base", "shaken", "rolled", DOWN, 0.08), goesTo(prop, "base", "rolled", "followed", AHEAD, 0.1),
      ]),
      { type: "apart", a: siteAt("die", "base"), b: siteAt("other", "base"), during: actingAt("followed"), minimum: 0.05 },
    ],
  });
}

function riffle(): IMotionFeatureCase {
  const { cut } = RIFFLED;
  /** How far the thumb pad of a half stands off the table, at the corner of that half. */
  const thumb = (side: "Left" | "Right", event: string, minimum: number, maximum: number): IMotionFeaturePromise => ({
    type: "past", point: region(`thumbPad${side}`), of: siteAt("deck", side === "Left" ? "leftHalf" : "rightHalf"), along: UP, during: actingAt(event), minimum, maximum,
  });
  return workCase({
    name: "game-riffle-shuffle", props: [BENCH, deck()], play: Play.riffleShuffle(RIFFLED),
    promises: [
      actingOrder("taken", "cut1", "run1", "closed1", "cut2", "run2", "closed2"),
      gripsOn("left", "deck", "leftHalf", "taken", "closed2"), gripsOn("right", "deck", "rightHalf", "taken", "closed2"),
      ...[1, 2].flatMap((i) => [
        goesTo("deck", "rightHalf", i === 1 ? "taken" : "closed1", `cut${i}`, RIGHT, cut - 0.002),
        still("deck", "rightHalf", i === 1 ? "taken" : "closed1", `closed${i}`),
        ...(["Left", "Right"] as const).flatMap((side) => [thumb(side, `cut${i}`, 0.007, 0.013), thumb(side, `run${i}`, -0.003, 0.003)]),
      ]),
      still("deck", "leftHalf", "start", "end"), eyesOn("deck", "topCard", actingAt("cut1", "run2")),
    ],
  });
}

function overhand(): IMotionFeatureCase {
  const { packets } = Play.SHUFFLES.overhand;
  return workCase({
    name: "game-overhand-shuffle", props: [{ ...deck(), held: { subject: "a", side: "left", site: "leftHalf" } }],
    play: Play.overhandShuffle(OVERHAND),
    promises: [
      actingOrder(...packets.flatMap((_, i) => [`drawn${i + 1}`, `dropped${i + 1}`])),
      gripsOn("right", "deck", "rightHalf", "packetHeld", "packetLeft"), owns("deck", actingDuring("start", "end")),
      eyesOn("deck", "topCard", actingAt("drawn1", "packetLeft")),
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
    name: "game-square-deck", props: [BENCH, deck()], play: Play.squareDeck(SQUARED),
    promises: [
      actingOrder("taken", "turned", "tap1", "tap1Up", "tap2", "tap2Up", "laid"),
      goesTo("deck", "leftHalf", "turned", "tap1", DOWN, 0.039), goesTo("deck", "leftHalf", "tap1Up", "tap2", DOWN, 0.039),
      still("deck", "leftHalf", "tap1", "tap2"), still("deck", "topCard", "taken", "laid"),
      touches("left", "deck", true, actingAt("tap1", "tap2")), touches("right", "deck", true, actingAt("tap1", "tap2")),
      touches("left", "deck", false, actingAt("end")), touches("right", "deck", false, actingAt("end")),
      eyesOn("deck", "topCard", actingAt("turned", "laid")),
    ],
  });
}

function playFromFan(): IMotionFeatureCase {
  return workCase({
    name: "game-play-from-fan", props: cards(), play: Play.fanCards(FAN),
    promises: [
      actingOrder("shown", "outerHeld", "fanned", "thinking", "cardTaken", "cardClear", "cardPlaced", "lowered"),
      owns("cards", actingDuring("start", "end")),
      goesTo("cards", "slot", "outerHeld", "fanned", undefined, 0.025),
      goesTo("card", "base", "cardTaken", "cardClear", UP, 0.05),
      // The other cards stay in the hand while one is drawn.
      { type: "travel", point: siteAt("cards", "pinch"), from: actingEvent("cardTaken"), to: actingEvent("cardClear"), maximum: 0.005 },
      still("card", "base", "cardPlaced", "end"), touches("right", "card", false, actingAt("end")),
      { type: "apart", a: siteAt("card", "base"), b: point(-0.1, TOP, 0.5), during: actingAt("cardPlaced"), maximum: 0.003 },
      // The printed underside of the card in the fan looks to the player and its back to whoever sits across.
      {
        type: "past", point: siteAt("card", "top"), of: siteAt("card", "base"), along: AHEAD, during: actingDuring("fanned", "cardTaken"), minimum: 0.0002,
      },
      { type: "aim", bone: "head", at: siteAt("cards", "slot"), during: actingAt("thinking"), maximum: 25 },
    ],
  });
}

/** The eyes rest on a site. */
const eyesOn = (prop: string, site: string, during: IMotionFeatureCase.Span): IMotionFeaturePromise => ({
  type: "aim", bone: "leftEye", at: siteAt(prop, site), during, maximum: 10,
});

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
    piece("white", "white", "e2"), piece("black", "black", "d3"), piece("between", "white", "e3"),
  ];
}

/** The pawn on e2 takes the one on d3 close past the one on e3, and the same hand stops the clock. */
const CAPTURE = {
  hand: "right", piece: "white", from: siteOf("board", "e2"), to: siteOf("board", "d3"), lift: 0.08,
  captured: { piece: "black", aside: world(-0.3, TOP, 0.46) },
  clock: { prop: "clock", button: "leftButton", digit: "indexPad", travel: Social.REFERENCE.chessClock.buttonTravel, reach: 0.5, dwell: 0.12, gap: 0.1, withdraw: 0.6 },
  body: { gaze: { target: siteOf("board", "d3"), recruit: "head" } },
  seconds: { reach: 0.6, lift: 0.3, carry: 0.4, withdraw: 0.4 },
} as const satisfies Play.IPieceMove;

/** Two dice, one on the other in the closed hand, that part as they roll. */
const ROLL = {
  hand: "right", dice: [{ prop: "die", velocity: { x: 0.15, y: 0.2, z: 0.8 } }, { prop: "other", velocity: { x: -0.15, y: 0.1, z: 0.6 } }], ...Play.DICE,
} as const satisfies Play.IDiceRoll;

function dice(): readonly Prop[] {
  const die = (id: string, site: "grip" | "base"): Prop => inHand(id, AutoMovieArchetypeDie.create({ location: LOCATION, id, mass: 0.005 }), "right", site);
  return [BENCH, die("die", "grip"), die("other", "base")];
}

function deck(): Prop {
  return loose("deck", Social.create({ location: LOCATION, id: "deck", kind: "cardDeck", ...Social.REFERENCE.cardDeck }), at(0, TOP, 0.45));
}

/** The near inner corner of each half, 1 cm off the table and down on it. The upper half lies at the player's right then. */
const { cardWidth, cardLength } = Social.REFERENCE.cardDeck;
const corner = (half: "leftHalf" | "rightHalf", inner: 1 | -1, metres: number) => ({
  type: "proportional", of: siteOf("deck", half), x: { metres: inner * cardWidth / 2 }, y: { metres }, z: { metres: 0.01 - cardLength / 2 },
  facing: { y: { x: inner, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 } },
} as const);
const RIFFLED = {
  deck: "deck", draws: "right", ...Play.SHUFFLES.riffle,
  body: { gaze: { target: siteOf("deck", "topCard"), recruit: "head" } },
  corners: {
    upper: { up: corner("rightHalf", 1, 0.01), down: corner("rightHalf", 1, 0) }, lower: { up: corner("leftHalf", -1, 0.01), down: corner("leftHalf", -1, 0) },
  },
} as const satisfies Play.IRiffle;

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
  cards: "cards", holds: "left", spread: 25,
  at: { out: 0.1, up: -0.45, ahead: 0.95, y: { x: 0, y: -1, z: -0.2 }, z: { x: -1, y: 0, z: 0 } },
  draw: {
    card: "card", clear: facing(-0.1, 1.35, 0.35, { x: 0, y: 0.3, z: 1 }, UP), onto: world(-0.1, TOP, 0.5),
    seconds: { reach: 0.5, draw: 0.5, play: 0.8, withdraw: 0.5 },
  },
  seconds: { raise: 0.7, reach: 0.5, spread: 0.5, leave: 0.4, think: 1.2, lower: 0.6 },
} as const satisfies Play.IFanCards;

const SQUARED = {
  deck: "deck", holds: { left: { site: "leftHalf", along: 0.02 }, right: { site: "rightHalf", along: -0.02 } },
  body: { gaze: { target: siteOf("deck", "topCard"), recruit: "head" } },
  rest: world(0, TOP, 0.45), above: onEdge(0.04), edge: onEdge(0), taps: 2,
  seconds: { reach: 0.7, turn: 0.5, tap: 0.15, withdraw: 0.6 },
} as const satisfies Play.ISquareDeck;

const OVERHAND = {
  deck: "deck", hand: "right",
  body: { gaze: { target: siteOf("deck", "topCard"), recruit: "head" } },
  // The deck stands on its long edge in the palm, and the packets come up out of it.
  at: { out: 0.2, up: -0.5, ahead: 0.85, y: { x: -1, y: 0, z: 0 }, z: { x: 0, y: 0, z: -1 } }, ...Play.SHUFFLES.overhand,
} as const satisfies Play.IOverhand;
