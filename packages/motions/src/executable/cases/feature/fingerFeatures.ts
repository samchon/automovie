import {
  AutoMovieArchetypeBanknote,
  AutoMovieArchetypeBook,
  AutoMovieArchetypePen,
  AutoMovieArchetypePlayingCard,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { textFeatures } from "./textFeatures";

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

interface IFingerStage {
  book?: AutoMovieArchetypeBook.IParams;
  pen?: AutoMovieArchetypePen.IParams;
  card?: AutoMovieArchetypePlayingCard.IParams;
}

/**
 * A hand pinches the edge of a book's page, turns the leaf, and goes back
 * empty: the pinch closes on the page edge before the page is turned, and the
 * grip is open only between the two.
 */
export function fingerFeatures(stage: IFingerStage = {}): readonly IMotionFeatureCase[] {
  const event = (name: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event: name,
    action: "turnPage",
  });
  return [...pageTurns(event, stage.book), ...placements(stage.card), twisted(stage.pen), ...textFeatures()];
}

/** A page turned by each hand. */
function pageTurns(
  event: (name: string) => IMotionFeatureCase.IEvent,
  book: IFingerStage["book"],
): readonly IMotionFeatureCase[] {
  return (["right", "left"] as const).map(
    (side): IMotionFeatureCase => ({
      name: `finger-turn-page-${side}`,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [AutoMovieMotionHumanObject.prop({
          id: "book",
          location: here(),
          subject: AutoMovieArchetypeBook.create(book ?? DEFAULT_BOOK),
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
function placements(card: IFingerStage["card"]): readonly IMotionFeatureCase[] {
  return (
    [
      {
        name: "finger-deal-card",
        action: "dealCard",
        piece: "card",
        model: () => AutoMovieArchetypePlayingCard.create(card ?? DEFAULT_CARD),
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

/** A pen held in the right hand is turned about its grip and stays held. */
function twisted(pen: IFingerStage["pen"]): IMotionFeatureCase {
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
      return [held("pen", AutoMovieArchetypePen.create(pen ?? DEFAULT_PEN))];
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

const DEFAULT_BOOK: AutoMovieArchetypeBook.IParams = {
  location: here(),
  length: 0.206,
  width: 0.133,
  thickness: 0.024,
  leaf: 0.0001,
  mass: 0.25,
};

const DEFAULT_CARD: AutoMovieArchetypePlayingCard.IParams = {
  location: here(),
  thickness: 0.0003,
  mass: 0.0018,
};

const DEFAULT_PEN: AutoMovieArchetypePen.IParams = {
  location: here(),
  length: 0.147,
  thickness: 0.009,
  mass: 0.007,
};
