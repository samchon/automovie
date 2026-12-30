import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { carvedForm } from "../detail-forms/carvedForm";
import { ringForm } from "../detail-forms/ringForm";
import { GUN_WHEEL_NAVE } from "../firearm-geometry/GUN_WHEEL_NAVE";
import { GUN_WHEEL_RIM } from "../firearm-geometry/GUN_WHEEL_RIM";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import type { ICarriageWheelSizes } from "./ICarriageWheelSizes";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The share of the radius at which the felloes begin. */
const FELLOE: number = 0.86;

/** The rim's section as shares of its own wall. */
const RIM = ringForm(
  GUN_WHEEL_RIM.map(([share, height]) => [
    quotient<never>(difference<never>(share, FELLOE), difference<never>(1, FELLOE)),
    height,
  ] as const),
);

/** A spoke from the nave to the rim: square and stout at its foot, oval and slender above. */
const SPOKE = carvedForm("y", [
  [0, 0.8, 1, 6],
  [0.15, 0.8, 1, 5],
  [0.22, 0.66, 0.84, 2],
  [0.8, 0.6, 0.78, 2],
  [1, 0.66, 0.84, 2],
]);

/**
 * A spoked wheel about its own middle, its axle along `+Y`.
 *
 * Its port `base` is its middle. The site `rim` is where a hand takes it from above when `+Z`
 * points up.
 *
 * @param kg Its mass, kilograms; by its matter when absent.
 */
export function declareCarriageWheel(
  size: ICarriageWheelSizes,
  kg: number | undefined,
): IAutoMoviePartAssembly {
  const { radius, bore, width, nave, spoke } = size;
  const felloe: Measure = times(FELLOE, radius);
  const wood = { matter: "wood", ...(size.color !== undefined ? { color: size.color } : {}) } as const;
  const long: Measure = less(felloe, nave);
  const middle: Measure = times(0.5, plus(felloe, nave));
  const half = (turn: IObjectPart.Turn): IObjectPart.IPiece =>
    turnedPiece(
      [
        { y: 0, radius: nave, bore },
        { y: times(0.5, size.naveLength), radius: nave, bore },
      ],
      { ...wood, turn },
    );
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(
      {
        disc: turnedPiece(
          [
            { y: times(-0.5, quantity("width")), radius: quantity("radius"), bore: times(FELLOE, quantity("radius")) },
            { y: times(0.5, quantity("width")), radius: quantity("radius"), bore: times(FELLOE, quantity("radius")) },
          ],
          {
            ...wood,
            sizing: {
              draw: {
                family: "carriageWheel",
                units: { radius: "m", width: "m", nave: "m" },
                constraints: [{
                  terms: { radius: FELLOE, nave: -1 },
                  minimum: 0,
                  open: "minimum",
                  reason: "The spokes need a positive length between the nave and the felloe.",
                }],
              },
              bindings: { radius, width, nave },
            },
          },
        ),
        "nave-out": half(OBJECT_TURNS.IDENTITY),
        "nave-in": half(OBJECT_TURNS.Y_TO_NEG_Y),
      },
      [[/^disc$/, RIM], GUN_WHEEL_NAVE],
    ),
    groups: [{
      index: "spoke",
      count: {
        name: "spokes", value: size.spokes, least: 3, most: MOST_COPIES,
        reason: "Three spokes hold a rim round its hub.",
      },
      each: {
        pieces: {
          "spoke-{spoke.number}": rodPiece(spoke, long, {
            ...wood,
            drawing: SPOKE,
            mount: [0, times(-1, middle), 0],
            turns: [
              { axis: "y", degrees: MEASURE.over(times(360, { dimension: "{spoke}" }), size.spokes) },
              { axis: "z", degrees: -90 },
              { axis: "y", degrees: -90 },
            ],
          }),
        },
      },
    }],
    sites: {
      rim: bodyGrip(
        [0, 0, times(0.5, plus(radius, felloe))],
        "x+z",
        width,
        times(0.5, less(radius, felloe)),
        { matter: "wood" },
      ),
    },
  });
}
