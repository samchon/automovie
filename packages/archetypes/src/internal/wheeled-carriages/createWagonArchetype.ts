import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeWagon } from "../../models/vehicles/land/AutoMovieArchetypeWagon";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_COLORS } from "./CART_COLORS";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Four-wheeled wagon. */
export function createWagonArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    "wagon",
    params,
    drawCart("wagon", params, seed),
    declareWagon(params.spokes),
  );
}
type Dimension = AutoMovieArchetypeCart.Dimension;

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

/**
 * An open body of boards on two bolsters over the running gear, with a tongue.
 * The front axle turns under its bolster until a wheel comes beside the body.
 */
function declareWagon(spokes: number | undefined): ICartForm[] {
  const bedDepth = quantity<Dimension>("bedDepth");
  const board = quantity<Dimension>("board");
  const length = quantity<Dimension>("length");
  const track = quantity<Dimension>("track");
  const wheelbase = quantity<Dimension>("wheelbase");
  const width = quantity<Dimension>("width");
  const radius = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const front = scaled(0.5, quantity<Dimension>("frontWheelDiameter"));
  const axle = scaled(0.5, quantity<Dimension>("axleDiameter"));
  const bolster = quantity<Dimension>("bolsterDepth");
  const foot = sum(front, quantity<Dimension>("noseRise"));
  // The end boards close over both side boards.
  const across = scaled(2, quantity<Dimension>("noseAcross"));
  const paint = {
    color: CART_COLORS.coachPaint,
    density: MATERIAL_DENSITIES.pine,
  };
  const wood = { color: CART_COLORS.wood, density: MATERIAL_DENSITIES.oak };
  // Turned to the left, the rear of the left wheel comes in toward the body.
  const lock: Bind<IAutoMovieModelJointTravel.IEnd> = {
    point: {
      part: "front-wheel-left",
      axes: "model",
      offset: {
        x: scaled(-0.5, quantity<Dimension>("wheelWidth")),
        z: scaled(-1, front),
      },
    },
    plane: {
      ...placeCart(sum(scaled(0.5, across), quantity<Dimension>("turnGap")), 0, 0),
      facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  };
  return [
    ...declareCartGear({
      wheelbase,
      track,
      radii: [front, radius],
      spokes: [spokes ?? 12, spokes ?? 14],
      pole: quantity<Dimension>("poleLength"),
      tip: quantity<Dimension>("tongueHeight"),
      lock,
      surface: "steel",
    }),
    {
      ...declareBoxes<Dimension>([
        {
          // Centred over the middle of the wheelbase.
          id: "bed-floor",
          size: [width, quantity<Dimension>("floorBoard"), length],
          on: placeCart(0, foot, scaled(0.5, wheelbase)),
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
          // Seated on the hind axle, whose middle its foot reaches.
          id: "bolster-hind",
          size: [width, difference(foot, radius), bolster],
          on: placeCart(0, foot, 0),
          by: { y: "max" },
          ...wood,
        },
        {
          // The front axle turns under this one, which leaves the tongue ahead of
          // it free to rise.
          id: "bolster-front",
          size: [width, difference(foot, sum(front, axle)), bolster],
          on: placeCart(0, foot, wheelbase),
          by: { y: "max", z: "max" },
          ...wood,
        },
      ]),
      sites: [
        {
          id: "bed",
          kind: "surface",
          at: { part: "bed-floor", align: { y: "max" } },
          width,
          depth: length,
        },
      ],
      relations: [
        {
          type: "apart",
          things: ["front-wheel-left", "front-wheel-right"],
          from: ["bed-floor", "bed-left", "bed-right", "bed-front", "bolster-front"],
        },
        { type: "apart", things: ["pole"], from: ["bed-floor", "bed-front", "bolster-front"] },
      ],
    },
  ];
}
