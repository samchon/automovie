import {
  AutoMovieArchetypeBanknote,
  AutoMovieArchetypeBook,
  AutoMovieArchetypePen,
  AutoMovieArchetypePlayingCard,
} from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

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
  return [...pageTurns(event, stage.book), ...placements(stage.card), twisted(stage.pen)];
}

/** A page turned by each hand. */
function pageTurns(
  event: (name: string) => IMotionFeatureCase.IEvent,
  book: IFingerStage["book"],
): readonly IMotionFeatureCase[] {
  return (["right", "left"] as const).map(
    (side): IMotionFeatureCase => ({
      name: `finger-turn-page-${side}`,
      location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 45, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [AutoMovieMotionHumanObject.prop({
          id: "book",
          location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 50, column: 11 },
          subject: AutoMovieArchetypeBook.create(book ?? DEFAULT_BOOK),
          frame: { position: { x: 0, y: 0.8, z: 0.35 }, rotation: AutoMovieGeometryQuaternion.identity() },
        })];
      },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "stand",
            location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 59, column: 13 },
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          })
          .play({
            id: "turnPage",
            location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 64, column: 13 },
            ...AutoMovieMotionHumanFingerActs.turnPage({
              book: "book",
              side,
              angle: 150,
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
          location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 128, column: 9 },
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
      location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 143, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() { return [held(row.piece, row.model())]; },
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: row.action,
          location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 149, column: 11 },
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
    location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 213, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [held("pen", AutoMovieArchetypePen.create(pen ?? DEFAULT_PEN))];
    },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "regrasp",
        location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 221, column: 9 },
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
      location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 255, column: 7 },
      subject: model,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    }),
    held: { subject: "a", side: "right", site: "grip" },
  };
}

/** The mark a piece is set down on, ahead and right of the body at table height. */
const DEALT: IAutoMovieVector3 = { x: -0.2, y: 0.95, z: 0.3 };

/** The piece lands on its mark within a centimetre. */
const PLACED: number = 0.01;

const DEFAULT_BOOK: AutoMovieArchetypeBook.IParams = {
  location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 270, column: 3 },
  length: 0.206,
  width: 0.133,
  thickness: 0.024,
  leaf: 0.0001,
  mass: 0.25,
};

const DEFAULT_CARD: AutoMovieArchetypePlayingCard.IParams = {
  location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 279, column: 3 },
  thickness: 0.0003,
  mass: 0.0018,
};

const DEFAULT_PEN: AutoMovieArchetypePen.IParams = {
  location: { file: "packages/motions/src/executable/cases/feature/fingerFeatures.ts", line: 285, column: 3 },
  length: 0.147,
  thickness: 0.009,
  mass: 0.007,
};
