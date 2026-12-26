import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ICartBody } from "./ICartBody";
import type { ICartTerms } from "./ICartTerms";
import { addCartTerms } from "./addCartTerms";
import { measureCartTerms } from "./measureCartTerms";
import { placeCart } from "./placeCart";

type Dimension = AutoMovieArchetypeCart.Dimension;

/** The bed's underside above the ground: its floor's top stands over the hind axle. */
const UNDER: ICartTerms = { wheelDiameter: 0.5, bedRise: 1, floorBoard: -1 };

/**
 * An open body of boards on a bolster over the only or hind axle.
 *
 * @param middle The bed's middle ahead of that axle; over it when null.
 */
export function declareCartBed(middle: ICartTerms | null): ICartBody {
  const bedDepth = quantity<Dimension>("bedDepth");
  const board = quantity<Dimension>("board");
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const radius = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const half: ICartTerms = { width: 0.5, board: 1 };
  const foot = measureCartTerms(UNDER);
  // The end boards close over both side boards.
  const across = scaled(2, measureCartTerms(half));
  const paint = { color: "coachPaint", density: MATERIAL_DENSITIES.pine };
  const wood = { color: "wood", density: MATERIAL_DENSITIES.oak };
  return {
    form: {
      ...declareBoxes<Dimension>([
        {
          id: "bed-floor",
          size: [width, quantity<Dimension>("floorBoard"), length],
          on: placeCart(0, foot, middle === null ? 0 : measureCartTerms(middle)),
          by: { y: "min" },
          ...wood,
        },
        {
          id: "bed-left",
          size: [board, bedDepth, length],
          on: { part: "bed-floor", align: { x: "max", y: "max" } },
          by: { x: "min", y: "min" },
          ...paint,
        },
        {
          id: "bed-right",
          size: [board, bedDepth, length],
          on: { part: "bed-floor", align: { x: "min", y: "max" } },
          by: { x: "max", y: "min" },
          ...paint,
        },
        {
          id: "bed-front",
          size: [across, bedDepth, board],
          on: { part: "bed-floor", align: { y: "max", z: "max" } },
          by: { y: "min", z: "min" },
          ...paint,
        },
        {
          id: "bed-rear",
          size: [across, bedDepth, board],
          on: { part: "bed-floor", align: { y: "max", z: "min" } },
          by: { y: "min", z: "max" },
          ...paint,
        },
        {
          // Seated on the axle, whose middle its foot reaches.
          id: "bolster-hind",
          size: [width, difference(foot, radius), quantity<Dimension>("bolsterDepth")],
          on: placeCart(0, foot, 0),
          by: { y: "max" },
          ...wood,
        },
      ]),
      fits: [
        {
          parts: [middle === null ? "axle" : "rear-axle", "bolster-hind"],
          depth: scaled(0.5, quantity<Dimension>("axleDiameter")),
        },
      ],
      sites: [
        {
          id: "inside",
          at: { part: "bed-floor", align: { y: "max" } },
          width,
          depth: length,
        },
      ],
    },
    floor: "bed-floor",
    half,
    front: addCartTerms([1, { length: 0.5, board: 1 }], [1, middle ?? {}]),
    under: UNDER,
    bolster: width,
    beside: ["bed-floor", "bed-left", "bed-right", "bed-front"],
    over: ["bed-floor", "bed-front"],
    constraints: [
      {
        terms: { bedRise: 1, floorBoard: -1, axleDiameter: -0.5 },
        minimum: 0,
        reason: "The bed's floor lies over the hind axle.",
      },
    ],
  };
}
