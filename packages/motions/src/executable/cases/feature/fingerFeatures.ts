import {
  AutoMovieArchetypeBanknote,
  AutoMovieArchetypeBook,
  AutoMovieArchetypePen,
  AutoMovieArchetypePhone,
  AutoMovieArchetypePlayingCard,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import { actingAt, actingDuring, actingEvent } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { textFeatures } from "./textFeatures";
import { facing, gripsOn, owns, region, siteAt, touches, UP, workCase, X } from "./workCase";

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/**
 * Fine work of the fingers: a page turned, a card dealt, banknotes counted, a held thing
 * taken in another hold and a reply typed.
 */
export function fingerFeatures(): readonly IMotionFeatureCase[] {
  const event = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "turnPage",
  });
  return [...pageTurns(event), ...placements(), piled(), twisted(), ...regrasped(), ...textFeatures()];
}

/**
 * A page turned by each hand: the pinch closes on the page edge before the page is
 * turned, the grip is open only between the two, and the hand goes back empty.
 */
function pageTurns(event: (name: string) => IMotionFeatureCase.IEvent): readonly IMotionFeatureCase[] {
  return (["right", "left"] as const).map(
    (side): IMotionFeatureCase => ({
      name: `finger-turn-page-${side}`,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [AutoMovieMotionHumanObject.prop({
          id: "book",
          location: here(),
          subject: AutoMovieArchetypeBook.create(BOOK),
          frame: { position: { x: 0, y: 0.8, z: 0.35 }, rotation: AutoMovieGeometryQuaternion.identity() },
        })];
      },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "stand",
            location: here(),
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          })
          .play({
            id: "turnPage",
            location: here(),
            ...AutoMovieMotionHumanFingerActs.turnPage({
              book: "book",
              side,
              angle: PAGE_ANGLE,
              approach: 0.6,
              turn: 0.8,
              recover: 0.5,
            }),
          });
      },
      promises: [
        { type: "order", instants: [event("pageHeld"), event("pageTurned")] },
        {
          type: "meet",
          a: { type: "site", prop: "book", site: "page-edge" },
          b: {
            type: "socket",
            subject: "a",
            socket: side === "right" ? "gripRight" : "gripLeft",
          },
          during: { type: "at", instants: [event("pageHeld")] },
        },
        {
          type: "contact",
          part: side === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "book",
          open: true,
          during: { type: "between", from: event("pageHeld"), to: event("pageTurned") },
        },
        {
          type: "contact",
          part: side === "right" ? "rightHand" : "leftHand",
          kind: "grip",
          with: "book",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        // The edge has gone the chord of the asked angle, and the leaf stays where it was let go.
        {
          type: "travel", point: { type: "site", prop: "book", site: "page-edge" },
          from: event("pageHeld"), to: event("pageTurned"), minimum: PAGE_CHORD - 2 * SITE, maximum: PAGE_CHORD + 2 * SITE,
        },
        {
          type: "travel", point: { type: "site", prop: "book", site: "page-edge" },
          from: event("pageTurned"), to: { type: "film", bound: "end" }, maximum: SITE,
        },
      ],
    }),
  );
}

/**
 * A card dealt and a banknote counted: the pinched piece is carried to the
 * mark, lands there, and is left behind as the hand goes back empty.
 */
function placements(): readonly IMotionFeatureCase[] {
  return (
    [
      {
        name: "finger-deal-card",
        action: "dealCard",
        piece: "card",
        model: () => AutoMovieArchetypePlayingCard.create(CARD),
        landed: "cardLanded",
        released: "cardDealt",
      },
      {
        name: "finger-count-money",
        action: "countMoney",
        piece: "note",
        model: () => AutoMovieArchetypeBanknote.create({
          location: here(),
        }),
        landed: "pieceLanded",
        released: "pieceCounted",
      },
    ] as const
  ).map((row): IMotionFeatureCase => {
    const event = (name: string): IMotionFeatureCase.IEvent => ({
      type: "event",
      subject: "a",
      event: name,
      action: row.action,
    });
    return {
      name: row.name,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [held(row.piece, row.model())]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: row.action,
          location: here(),
          ...AutoMovieMotionHumanFingerActs[row.action]({
            piece: row.piece,
            side: "right",
            bearing: "base",
            target: {
              type: "world",
              transform: {
                position: DEALT,
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            approach: 0.6,
            hold: 0.2,
            recover: 0.5,
            setback: 0.05,
            retreat: 0.05,
          }),
        });
      },
      promises: [
        {
          type: "order",
          instants: [event(row.landed), event(row.released)],
        },
        {
          type: "meet",
          a: { type: "site", prop: row.piece, site: "base" },
          b: { type: "world", point: DEALT },
          during: {
            type: "at",
            instants: [event(row.landed), { type: "film", bound: "end" }],
          },
          within: PLACED,
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: row.piece,
          open: true,
          during: { type: "at", instants: [event(row.landed)] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: row.piece,
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    };
  });
}

/** A note is laid down, a second one is taken up and laid on it, and the first stays where it was counted. */
function piled(): IMotionFeatureCase {
  const note = () => AutoMovieArchetypeBanknote.create({ location: here() });
  const count = (piece: string, target: AutoMovieMotionHumanFingerActs.IPiecePlacement["target"]) => AutoMovieMotionHumanFingerActs.countMoney({
    piece, side: "right", bearing: "base", target,
    approach: 0.6, hold: 0.2, recover: 0.4, setback: 0.05, retreat: 0.05,
  });
  const first: IMotionFeatureCase.IEvent = { type: "event", subject: "a", action: "before1", event: "pieceCounted" };
  const last = actingEvent("pieceCounted");
  return workCase({
    name: "finger-count-money-pile",
    props: [held("first", note()), socialActCase.loose("second", note(), socialActCase.at(DEALT.x - 0.12, DEALT.y, DEALT.z))],
    before: [
      count("first", socialActCase.world(DEALT.x, DEALT.y, DEALT.z)),
      AutoMovieMotionHumanHandling.pickUp({ prop: "second", handle: "grip", hand: "right", lift: 0.05, reach: 0.4, gripClosed: 0.1 }),
    ],
    play: count("second", socialActCase.siteOf("first", "top")),
    promises: [
      { type: "order", instants: [first, actingEvent("start"), actingEvent("pieceLanded"), last] },
      {
        type: "meet", a: siteAt("first", "base"), b: { type: "world", point: DEALT }, within: PLACED,
        during: { type: "at", instants: [first, last] },
      },
      { type: "travel", point: siteAt("first", "base"), from: first, to: actingEvent("end"), maximum: SITE },
      touches("right", "first", false, actingDuring("start", "end")), touches("right", "second", true, actingDuring("start", "pieceLanded")),
      { type: "meet", a: siteAt("second", "base"), b: siteAt("first", "top"), within: PLACED, during: actingAt("pieceLanded", "end") },
      touches("right", "second", false, actingAt("end")),
    ],
  });
}

/** A pen held in the right hand is turned about its grip and stays held. */
function twisted(): IMotionFeatureCase {
  const regrasped: IMotionFeatureCase.IEvent = {
    type: "event",
    subject: "a",
    event: "regrasped",
    action: "regrasp",
  };
  return {
    name: "finger-regrasp-twist",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [held("pen", AutoMovieArchetypePen.create(PEN))];
    },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "regrasp",
        location: here(),
        ...AutoMovieMotionHumanFingerActs.regrasp({
          prop: "pen",
          side: "right",
          move: { type: "twist", axis: "grip", angle: 90 },
          duration: 0.6,
        }),
      });
    },
    promises: [
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: "pen",
        open: true,
        during: {
          type: "between",
          from: { type: "film", bound: "start" },
          to: regrasped,
        },
      },
      // The pen turns about its own length: its point stays and the palm goes round it.
      {
        type: "travel", point: { type: "site", prop: "pen", site: "face" },
        from: { type: "film", bound: "start" }, to: regrasped, maximum: SITE,
      },
      {
        type: "travel", point: { type: "region", region: "palmRight" },
        from: { type: "film", bound: "start" }, to: regrasped, minimum: 0.03,
      },
    ],
  };
}

/**
 * What the right hand holds changes its hold without being put down: a phone slides to
 * another of its grips, a dowel rolls over the fingers, a pen goes into the palm, and a phone
 * goes over to the left hand.
 */
function regrasped(): readonly IMotionFeatureCase[] {
  const phone = () => AutoMovieArchetypePhone.create({ location: here(), id: "phone", model: "iphone16" });
  const regrasp = (prop: string, move: AutoMovieMotionHumanFingerActs.IRegrasp["move"], duration: number) =>
    AutoMovieMotionHumanFingerActs.regrasp({ prop, side: "right", move, duration });
  const whole = actingDuring("start", "regrasped");
  // The prop moves in the hand, not the hand about the prop.
  const stillHand: IMotionFeaturePromise = {
    type: "travel", point: region("palmRight"), from: actingEvent("start"), to: actingEvent("regrasped"), maximum: SITE,
  };
  return [
    workCase({
      name: "finger-regrasp-shift",
      props: [socialActCase.inHand("phone", phone(), "right", "grip")],
      play: regrasp("phone", { type: "shift", site: socialActCase.siteOf("phone", "pinch") }, 0.6),
      promises: [
        touches("right", "phone", true, whole), stillHand,
        gripsOn("right", "phone", "grip", "start", "start"), gripsOn("right", "phone", "pinch", "regrasped", "regrasped"),
      ],
    }),
    workCase({
      name: "finger-regrasp-roll",
      props: [dowel()],
      play: regrasp("dowel", { type: "roll", site: socialActCase.siteOf("dowel", "barrel") }, 0.8),
      promises: [
        touches("right", "dowel", true, whole), stillHand,
        {
          type: "travel", point: siteAt("dowel", "barrel"),
          from: actingEvent("start"), to: actingEvent("regrasped"), minimum: 2 * DOWEL.radius,
        },
      ],
    }),
    workCase({
      name: "finger-regrasp-stow",
      props: [held("pen", AutoMovieArchetypePen.create(PEN))],
      play: regrasp("pen", { type: "stow" }, 0.5),
      promises: [
        touches("right", "pen", true, whole),
        // The pen lies in the palm, and the three digits that held it are free.
        {
          type: "meet", a: siteAt("pen", "grip"), b: region("palmRight"), on: "surface",
          during: actingAt("regrasped"), within: PEN.thickness / 2 + SITE,
        },
        ...(["thumbPadRight", "indexPadRight", "middlePadRight"] as const).map((pad): IMotionFeaturePromise => ({
          type: "apart", a: region(pad), b: siteAt("pen", "grip"), during: actingAt("regrasped"), minimum: 0.02,
        })),
      ],
    }),
    workCase({
      name: "finger-regrasp-pass",
      props: [socialActCase.inHand("phone", phone(), "right", "grip")],
      // Ahead of the chest and facing it, where both hands reach it.
      before: [AutoMovieMotionHumanHandling.bring({
        width: 0, hold: 0.2, approach: 0.5,
        hands: { right: {
          prop: "phone", site: "screen", target: facing(0, 1.2, 0.36, { x: 0, y: 0, z: -1 }, { x: 0, y: -1, z: 0 }),
        } },
      })],
      play: regrasp("phone", { type: "pass", site: socialActCase.siteOf("phone", "topEdge") }, 0.8),
      promises: [
        touches("right", "phone", true, actingAt("start")), touches("left", "phone", false, actingAt("start")),
        { type: "bears", parts: ["leftHand", "rightHand"], least: 1, on: ["phone"], during: whole }, owns("phone", whole),
        gripsOn("left", "phone", "topEdge", "regrasped", "regrasped"), touches("left", "phone", true, actingAt("regrasped")),
        touches("right", "phone", false, actingAt("regrasped")),
      ],
    }),
  ];
}

/** The size of the dowel, metres. */
const DOWEL = { radius: 0.008, half: 0.03 } as const;

/** A short round stick in the fingertips of the right hand. */
function dowel(): NonNullable<IMotionFeatureCase["props"]>[number] {
  const { radius, half } = DOWEL;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const size = { grip: "precision", symmetry: "round", length: 2 * half } as const;
  return {
    ...rigidCaptureProp(
      { id: "dowel", location: here(), frame: socialActCase.at(0, 0, 0), points: {} }, "dowel",
      { mass: 0.008, centerOfMass: origin },
      [{
        id: "stick", material: "wood", kind: "capsule", radius, halfLength: half - radius,
        transform: socialActCase.at(0, 0, 0, 90, { x: 0, y: 0, z: 1 }),
      }],
      [
        toolCaseContact("grip", "handle", origin, UP, X, { ...size, aperture: 2 * radius }),
        toolCaseContact("barrel", "bar", origin, UP, X, { ...size, radius }),
      ],
    ),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

/** A prop the right hand pinches at `grip` as the film opens. */
function held(
  id: string,
  model: AutoMovieMotionHumanObject.IPlacement["subject"],
): NonNullable<IMotionFeatureCase["props"]>[number] {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id,
      location: here(),
      subject: model,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

/** The mark a piece is set down on, ahead and right of the body at table height. */
const DEALT: IAutoMovieVector3 = { x: -0.2, y: 0.95, z: 0.3 };

/** Degrees the page is turned. */
const PAGE_ANGLE = 150;

/** Metres from the first place of a page's edge to its last, for a leaf as wide as the book. */
const PAGE_CHORD: number = 2 * 0.133 * Math.sin(PAGE_ANGLE * Math.PI / 360);

/** The piece lands on its mark within a centimetre. */
const PLACED: number = 0.01;

const BOOK:AutoMovieArchetypeBook.IParams = {
  location: here(),
  length: 0.206,
  width: 0.133,
  thickness: 0.024,
  leaf: 0.0001,
  mass: 0.25,
};

const CARD:AutoMovieArchetypePlayingCard.IParams = {
  location: here(),
  thickness: 0.0003,
  mass: 0.0018,
};

const PEN:AutoMovieArchetypePen.IParams = {
  location: here(),
  length: 0.147,
  thickness: 0.009,
  mass: 0.007,
};
