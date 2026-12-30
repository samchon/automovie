import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { dressModel } from "../detail-forms/dressModel";
import { SPORT_DRESSES } from "./SPORT_DRESSES";

type Dimension = AutoMovieArchetypeGolfClub.Dimension;

/** How far the ends of a head draw in from the middle, along it from one end to the other. */
const ENDS: readonly (readonly [at: number, drawn: number])[] = [
  [0, 1],
  [0.04, 0.59],
  [0.12, 0.29],
  [0.25, 0.09],
  [0.4, 0],
  [0.6, 0],
  [0.75, 0.09],
  [0.88, 0.29],
  [0.96, 0.59],
  [1, 1],
];

/**
 * A quarter of the side of a head, from its face to its top: shares of its half depth and half
 * height. A blade has small edges, and a hollow head is round.
 */
const EDGE = {
  hollow: [
    [1, 0.6],
    [0.93, 0.83],
    [0.7, 1],
  ],
  solid: [
    [1, 0.8],
    [0.93, 0.95],
    [0.8, 1],
  ],
} as const;

/** How much of the half height and of the half depth each side of a head loses at its ends. */
const DRAWN = {
  hollow: { foot: 0.22, top: 0.28, back: 0.57 },
  solid: { foot: 0.2, top: 0.34, back: 0 },
} as const;

/** A club with a head rounded from heel to toe, a hollow one also toward its back. */
export function detailGolfClub(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeGolfClub.Affordance, Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
  /** Whether the back stands off the face, as a driver's does. */
  hollow: boolean,
): typeof model {
  if (detail !== "high") return model;
  const kind = hollow ? "hollow" : "solid";
  const { foot, top, back } = DRAWN[kind];
  const half = scaled<Dimension>(0.5, quantity("headDepth"));
  const fall = scaled<Dimension>(0.5, quantity("setback"));
  const rising = EDGE[kind];
  const side = [
    ...rising,
    ...[...rising].reverse().map(([u, v]) => [-u, v] as const),
    ...rising.map(([u, v]) => [-u, -v] as const),
    ...[...rising].reverse().map(([u, v]) => [u, -v] as const),
  ];
  return dressModel(model, detail, SPORT_DRESSES.golfClub, () => [{
    part: "head",
    form: {
      type: "finish",
      bodies: [{
        form: {
          type: "drawn",
          axis: "z",
          stations: ENDS.map(([at, drawn]) => ({
            at,
            section: {
              type: "polygon",
              points: side.map(([u, v]) => {
                const deep = u < 0 ? scaled<Dimension>(u, difference<Dimension>(1, scaled<Dimension>(back, drawn))) : u;
                const high = scaled<Dimension>(v, difference<Dimension>(1, scaled<Dimension>(v < 0 ? foot : top, drawn)));
                // The face leans back by the loft, and so does the back of a blade.
                const lean = hollow ? scaled<Dimension>(0.5, sum<Dimension>(deep, 1)) : 1;
                return [[0, sum(scaled(deep, half), scaled<Dimension>(scaled<Dimension>(-1, scaled<Dimension>(high, lean)), fall))], high] as const;
              }),
            },
          })),
        },
      }],
    },
  }]);
}
