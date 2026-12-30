import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import type { IBoatForm } from "./IBoatForm";

type Row = IAutoMovieModelConstraint<AutoMovieArchetypeBoat.Dimension>;

const HULL: readonly Row[] = [
  {
    terms: { depth: 1, draft: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The gunwale stands over the water.",
  },
  {
    terms: { length: 1, parallel: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The sides close toward both ends.",
  },
];

const OARED: readonly Row[] = [
  {
    terms: { oarLength: 1, oarInboard: -1, bladeLength: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The blade stands outboard of the lock.",
  },
  {
    terms: { oarInboard: 1, gripLength: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The handle ends inboard of the lock.",
  },
];

/**
 * What a boat's own sizes owe each other: its seats stand inside it, over its
 * floor and under its gunwale, and its oars reach the water past its side.
 *
 * @param thwarts How many thwarts a crew with sweeps has.
 * @param fitted Whether the hull carries locks and oars.
 */
export function listBoatConstraints(
  { stern, rowing }: IBoatForm,
  thwarts: number,
  fitted: boolean,
): Row[] {
  return [
    ...HULL,
    ...(fitted ? OARED : []),
    ...seats(rowing, stern === "sharp" ? { post: -0.5 } : { transomBoard: -1 }, thwarts, fitted),
  ];
}

/** What the seats owe the hull, whose stern takes `end` from the boat's length. */
function seats(
  rowing: IBoatForm["rowing"],
  end: Row["terms"],
  thwarts: number,
  fitted: boolean,
): Row[] {
  switch (rowing) {
    case "paddles":
      return [
        {
          terms: { depth: 1, seatHeight: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The seats hang under the gunwale.",
        },
        {
          terms: {
            seatHeight: 1,
            seatBoard: -1,
            bottomBoard: -1,
            floorBoard: -1,
          },
          minimum: 0,
          reason: "The seats stand over the floorboards.",
        },
        {
          terms: { length: 0.5, bowSeatAhead: -1, post: -0.5 },
          minimum: 0,
          reason: "The bow seat stands behind the stem.",
        },
        {
          terms: {
            length: 0.5,
            sternSeatAstern: -1,
            thwartDepth: -1,
            ...end,
          },
          minimum: 0,
          reason: "The stern seat stands ahead of the stern's end.",
        },
      ];
    case "sculls":
      return [
        {
          terms: { lockOverSeat: 1, lock: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The thwarts stand under the gunwale.",
        },
        {
          terms: {
            depth: 1,
            lock: 1,
            lockOverSeat: -1,
            seatBoard: -1,
            bottomBoard: -1,
            floorBoard: -1,
          },
          minimum: 0,
          reason: "The thwarts stand over the floorboards.",
        },
        {
          terms: {
            length: 0.5,
            lockAft: -1,
            forwardThwart: -1,
            thwartDepth: -1,
            post: -0.5,
          },
          minimum: 0,
          open: "minimum",
          reason: "The forward thwart stands behind the stem.",
        },
        {
          terms: { sternThwart: 1, thwartDepth: -1, ...end },
          minimum: 0,
          reason: "The stern seat stands ahead of the stern's end.",
        },
        {
          terms: { length: 0.5, lockAft: 1, sternThwart: -1 },
          minimum: 0,
          reason: "The stern seat stands astern of the rower.",
        },
      ];
    case "sweeps":
      return [
        {
          terms: {
            depth: 1,
            thwartBelow: -1,
            seatBoard: -1,
            bottomBoard: -1,
            floorBoard: -1,
          },
          minimum: 0,
          reason: "The thwarts stand over the floorboards.",
        },
        {
          terms: { thwartRoom: 1, thwartDepth: -1 },
          minimum: 0.1,
          reason: "A rower's legs pass between two thwarts.",
        },
        ...(fitted ? [
          {
            terms: {
              parallel: 0.5,
              thwartRoom: scaled<never>(0.5, difference<never>(1, thwarts)),
              thwartDepth: -0.5,
              lockAft: -1,
            },
            minimum: 0,
            reason: "Every oarlock stands where the sides run parallel.",
          },
          {
            terms: { beam: 0.5, oarInboard: -1 },
            minimum: 0,
            reason: "Two rowers share a thwart, so neither handle passes its middle.",
          },
        ] : []),
      ];
  }
}
