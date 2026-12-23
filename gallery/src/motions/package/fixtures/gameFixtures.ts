import {
  AutoMovieArchetypeChessBoard, AutoMovieArchetypeChessPiece, AutoMovieArchetypeDie, AutoMovieArchetypePlayingCard,
  AutoMovieArchetypeTabletopSocialProps as Social,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanPlay as Play } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

type Prop = IAutoMovieMotionPerformance.IProp;

const { act }: typeof SceneBuild = SceneBuild;
const { TOP, UP, X, at, bench, facing, fixture, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/gameFixtures.ts", line: 1, column: 1,
};

/** A capture at chess, a throw of two dice, two shuffles, a squared deck and a card played out of a fan. */
export function gameFixtures(): readonly MotionFixture[] {
  return [
    work({ props: board(), play: act("movePiece", CAPTURE) }),
    work({ props: dice(), play: act("rollDice", ROLL) }),
    work({ props: [bench(), deck()], play: act("riffleShuffle", RIFFLED) }),
    work({ props: [{ ...deck(), held: { subject: "a", side: "left", site: "leftHalf" } }], play: act("overhandShuffle", OVERHAND) }),
    work({ props: [bench(), deck()], play: act("squareDeck", SQUARED) }),
    work({ props: cards(), play: act("fanCards", FAN) }),
  ];
}

/** The board lies before the player, whose own side has the rank 1. */
const BOARD = { square: 0.055, border: 0.02, thickness: 0.015, mass: 1.2 } as const;

function board(): readonly Prop[] {
  const piece = (id: string, side: "white" | "black", square: AutoMovieArchetypeChessBoard.Square): Prop => ({
    ...loose(id, AutoMovieArchetypeChessPiece.create({ location: LOCATION, id, kind: "pawn", side, mass: 0.025 }), at(0, 0, 0)),
    mounted: { prop: "board", point: square, offset: at(0, 0, 0) },
  });
  return [
    bench(),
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
  return [bench(), die("die", "grip"), die("other", "base")];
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
    bench(),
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
