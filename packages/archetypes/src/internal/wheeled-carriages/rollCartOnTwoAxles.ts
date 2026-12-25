import type { AutoMovieModelMaterial } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_FRONT_CONSTRAINTS } from "./CART_FRONT_CONSTRAINTS";
import type { ICartBody } from "./ICartBody";
import type { ICartBuild } from "./ICartBuild";
import { addCartTerms } from "./addCartTerms";
import { coupleCartBody } from "./coupleCartBody";
import { declareCartGear } from "./declareCartGear";
import { deriveCartNose } from "./deriveCartNose";
import { measureCartTerms } from "./measureCartTerms";
import { placeCart } from "./placeCart";

type Dimension = AutoMovieArchetypeCart.Dimension;

/**
 * A body on two axles. The front one turns under a bolster until a wheel comes
 * beside the body, and carries a pole that rises until it comes under the body.
 *
 * @param spokes How many spokes each front and each hind wheel has.
 * @param surface What the tyres are made of, where a source says.
 */
export function rollCartOnTwoAxles(
  body: ICartBody,
  spokes: readonly [number, number],
  surface?: AutoMovieModelMaterial,
): ICartBuild {
  const wheelbase = quantity<Dimension>("wheelbase");
  const front = scaled(0.5, quantity<Dimension>("frontWheelDiameter"));
  const axle = scaled(0.5, quantity<Dimension>("axleDiameter"));
  const under = measureCartTerms(body.under);
  return {
    forms: [
      ...declareCartGear({
        wheelbase,
        track: quantity<Dimension>("track"),
        radii: [front, scaled(0.5, quantity<Dimension>("wheelDiameter"))],
        spokes,
        pole: quantity<Dimension>("poleLength"),
        tip: quantity<Dimension>("tongueHeight"),
        // Turned to the left, the rear of the left wheel comes in toward the body.
        lock: {
          point: {
            part: "front-wheel-left",
            axes: "model",
            offset: {
              x: scaled(-0.5, quantity<Dimension>("wheelWidth")),
              z: scaled(-1, front),
            },
          },
          plane: {
            ...placeCart(
              sum(quantity<Dimension>("noseAcross"), quantity<Dimension>("turnGap")),
              0,
              0,
            ),
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
        },
        // Turned to the right, the rear of the right wheel comes in toward the body.
        reverseLock: {
          point: {
            part: "front-wheel-right",
            axes: "model",
            offset: {
              x: scaled(0.5, quantity<Dimension>("wheelWidth")),
              z: scaled(-1, front),
            },
          },
          plane: {
            ...placeCart(
              scaled(
                -1,
                sum(quantity<Dimension>("noseAcross"), quantity<Dimension>("turnGap")),
              ),
              0,
              0,
            ),
            facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
        },
        ...(surface === undefined ? {} : { surface }),
      }),
      body.form,
      {
        ...declareBoxes<Dimension>([
          {
            // The front axle turns under it, and it leaves the pole ahead of it free
            // to rise.
            id: "bolster-front",
            size: [
              body.bolster,
              difference(under, sum(front, axle)),
              quantity<Dimension>("bolsterDepth"),
            ],
            on: placeCart(0, under, wheelbase),
            by: { y: "max", z: "max" },
            color: "wood",
            density: MATERIAL_DENSITIES.oak,
          },
        ]),
        relations: [
          {
            type: "apart",
            things: ["front-wheel-left", "front-wheel-right"],
            from: [...body.beside, "bolster-front"],
          },
          { type: "apart", things: ["pole"], from: [...body.over, "bolster-front"] },
        ],
      },
    ],
    constraints: [
      ...coupleCartBody({ track: 1 }, body),
      ...CART_FRONT_CONSTRAINTS,
      {
        terms: addCartTerms(
          [1, body.under],
          [-1, { frontWheelDiameter: 0.5, axleDiameter: 0.5 }],
        ),
        minimum: 0.01,
        reason: "The body's floor lies over the front axle.",
      },
      {
        terms: addCartTerms([1, body.front], [-1, { wheelbase: 1, poleHitch: 1 }]),
        minimum: 0,
        reason: "The body reaches ahead of the pole's hinge, where the raised pole meets it.",
      },
    ],
    laws: deriveCartNose(body),
  };
}
