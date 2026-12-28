import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { MEASURE } from "../authored-measures/MEASURE";
import { POTTERY_WHEEL_COLORS } from "../handheld-accessories/POTTERY_WHEEL_COLORS";
import { POTTERY_WHEEL_SIZE } from "../handheld-accessories/POTTERY_WHEEL_SIZE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/** Density of wet throwing clay, kg/m³. */
const WET_CLAY: number = 1800;

/**
 * A potter's wheel standing on the origin along `+Y`, with its endlessly turning `head`
 * carrying the clay whose wall rises along `raise`.
 */
export function declarePotteryWheelPart(
  params: AutoMovieArchetypePotteryWheel.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(POTTERY_WHEEL_SIZE, params);
  const colors = { ...POTTERY_WHEEL_COLORS, ...params.colors };
  const { height, head, headThickness, column, clay, floor, wall, start, rise, mark } = size;
  const standHeight: Measure = less(height, headThickness);
  const rising: Measure = less(start, floor);
  const drawn: Measure = plus(rising, rise);
  const bore: Measure = less(clay, wall);
  const thinBore: Measure = less(clay, over(times(wall, rising), drawn));
  const lumpTop: Measure = plus(height, floor);
  const wallVolume: Measure = product<string>(
    Math.PI,
    less(times(clay, clay), times(bore, bore)),
    rising,
  );

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        stand: rodPiece(times(0.5, column), standHeight, {
          matter: "steel",
          color: colors.stand,
          at: [0, times(0.5, standHeight), 0],
        }),
        head: rodPiece(times(0.5, head), headThickness, {
          matter: "steel",
          color: colors.head,
          at: [0, less(height, times(0.5, headThickness)), 0],
          on: "head",
        }),
        lump: rodPiece(clay, floor, {
          matter: "ceramic",
          kgPerM3: WET_CLAY,
          color: colors.clay,
          at: [0, plus(height, times(0.5, floor)), 0],
          on: "head",
        }),
        wall: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: clay, inner: bore },
              { y: rising, outer: clay, inner: bore },
            ],
          },
          matter: "ceramic",
          kgPerM3: WET_CLAY,
          volume: wallVolume,
          color: colors.clay,
          at: [0, lumpTop, 0],
          on: "head",
          sites: {
            outside: {
              at: [0, rising, clay],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
              surface: { type: "point" },
              matter: "ceramic",
            },
            inside: {
              at: [0, rising, bore],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              surface: { type: "point" },
              matter: "ceramic",
            },
          },
          form: {
            control: "raise",
            rows: [
              { at: 0 },
              {
                at: rise,
                shape: {
                  type: "tube",
                  stations: [
                    { y: 0, outer: clay, inner: thinBore },
                    { y: drawn, outer: clay, inner: thinBore },
                  ],
                },
                sites: {
                  outside: [0, drawn, clay],
                  inside: [0, drawn, thinBore],
                },
              },
            ],
          },
        },
      },
      FITTING_DETAILS.potteryWheel,
    ),
    moves: {
      head: {
        type: "hinge",
        at: [0, height, 0],
        range: "endless",
      },
    },
    sites: {
      mark: {
        on: "head",
        at: [0, height, mark],
        turn: tilted("y", -90),
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
