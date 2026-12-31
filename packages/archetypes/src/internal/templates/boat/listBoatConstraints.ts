import type { IAutoMovieModelConstraint } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { BoatDimension } from "./BoatDimension";
import type { IBoatForm } from "./IBoatForm";

/** Constraints coupling hull, seats and oars. */
export function listBoatConstraints(
  { stern, rowing }: IBoatForm,
  thwarts: number,
  fitted: boolean,
): IAutoMovieModelConstraint<BoatDimension>[] {
  const hull: IAutoMovieModelConstraint<BoatDimension>[] = [
    AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, draft: -1 }, minimum: 0, open: "minimum", reason: "The gunwale stands over the water." }),
    AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 1, parallel: -1 }, minimum: 0, open: "minimum", reason: "The sides close toward both ends." }),
  ];
  const oared: IAutoMovieModelConstraint<BoatDimension>[] = fitted
    ? [
        AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { oarLength: 1, oarInboard: -1, bladeLength: -1 }, minimum: 0, open: "minimum", reason: "The blade stands outboard of the lock." }),
        AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { oarInboard: 1, gripLength: -1 }, minimum: 0, open: "minimum", reason: "The handle ends inboard of the lock." }),
      ]
    : [];
  const end = stern === "sharp" ? { post: -0.5 } : { transomBoard: -1 };
  const seats: IAutoMovieModelConstraint<BoatDimension>[] =
    rowing === "paddles"
      ? [
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, seatHeight: -1 }, minimum: 0, open: "minimum", reason: "The seats hang under the gunwale." }),
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { seatHeight: 1, seatBoard: -1, bottomBoard: -1, floorBoard: -1 }, minimum: 0, reason: "The seats stand over the floorboards." }),
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, bowSeatAhead: -1, post: -0.5 }, minimum: 0, reason: "The bow seat stands behind the stem." }),
          AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, sternSeatAstern: -1, thwartDepth: -1, ...end }, minimum: 0, reason: "The stern seat stands ahead of the stern's end." }),
        ]
      : rowing === "sculls"
        ? [
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { lockOverSeat: 1, lock: -1 }, minimum: 0, open: "minimum", reason: "The thwarts stand under the gunwale." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, lock: 1, lockOverSeat: -1, seatBoard: -1, bottomBoard: -1, floorBoard: -1 }, minimum: 0, reason: "The thwarts stand over the floorboards." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, lockAft: -1, forwardThwart: -1, thwartDepth: -1, post: -0.5 }, minimum: 0, open: "minimum", reason: "The forward thwart stands behind the stem." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { sternThwart: 1, thwartDepth: -1, ...end }, minimum: 0, reason: "The stern seat stands ahead of the stern's end." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { length: 0.5, lockAft: 1, sternThwart: -1 }, minimum: 0, reason: "The stern seat stands astern of the rower." }),
          ]
        : [
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { depth: 1, thwartBelow: -1, seatBoard: -1, bottomBoard: -1, floorBoard: -1 }, minimum: 0, reason: "The thwarts stand over the floorboards." }),
            AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { thwartRoom: 1, thwartDepth: -1 }, minimum: 0.1, reason: "A rower's legs pass between two thwarts." }),
            ...(fitted
              ? [
                  AutoMovieArchetypeDraw.constraint<BoatDimension>({
                    terms: {
                      parallel: 0.5,
                      thwartRoom: AutoMovieArchetypeMeasure.product<never>([0.5, AutoMovieArchetypeMeasure.difference<never>(1, thwarts)]),
                      thwartDepth: -0.5,
                      lockAft: -1,
                    },
                    minimum: 0,
                    reason: "Every oarlock stands where the sides run parallel.",
                  }),
                  AutoMovieArchetypeDraw.constraint<BoatDimension>({ terms: { beam: 0.5, oarInboard: -1 }, minimum: 0, reason: "Two rowers share a thwart, so neither handle passes its middle." }),
                ]
              : []),
          ];
  return [...hull, ...oared, ...seats];
}
