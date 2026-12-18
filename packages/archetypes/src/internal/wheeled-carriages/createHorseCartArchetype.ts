import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeHorseCart } from "../../vehicles/land/AutoMovieArchetypeHorseCart";
import { EQUINE_HARNESS_ESTIMATES } from "../equine-equipment/EQUINE_HARNESS_ESTIMATES";
import { EQUINE_SADDLE_BEHIND } from "../equine-equipment/EQUINE_SADDLE_BEHIND";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_GIRTH } from "../quadruped-anatomy/HORSE_GIRTH";
import { HORSE_SHOULDER } from "../quadruped-anatomy/HORSE_SHOULDER";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Horse-drawn two-wheeled cart. */
export function createHorseCartArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHorseCart.Affordance,
  AutoMovieArchetypeHorseCart.Dimension
> {
  const dimensions = drawCart("cart", params, seed);
  if (!dimensions.success) return dimensions;
  const { values } = dimensions.value;
  const withers: number = values.withersHeight!;
  // Shafts no source measured reach past the horse's point of buttock by the
  // clearance; read shafts leave the clearance they leave, so it cannot be
  // stated beside them.
  const derived = {
    girth: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: HORSE_GIRTH, powers: { withers: 1 } }] },
      { withers },
    ),
    ...(values.shaftLength === undefined
      ? {
          shaftLength: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: HORSE_BODY.buttock, powers: { withers: 1 } },
                { factor: 1, powers: { clearance: 1 } },
              ],
            },
            { withers, clearance: values.clearance! },
          ),
        }
      : {
          clearance: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1, powers: { shaft: 1 } },
                { factor: -HORSE_BODY.buttock, powers: { withers: 1 } },
              ],
            },
            { shaft: values.shaftLength, withers },
          ),
        }),
  };
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareHorseCart({ ...values, ...derived } as Readonly<
        Record<AutoMovieArchetypeCart.Dimension, number>
      >),
      derived,
    ),
  );
}

/**
 * A body on the axle with a seat over it, two shafts reaching forward level at
 * the horse's tugs, and a single tree as wide as the barrel, level with the
 * points of shoulder, for the traces. The driving lines' grips stand at elbow
 * height above the seat, a third of the way from it to the single tree, which
 * is an estimate.
 */
function declareHorseCart(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const { COLORS, LINE, REST, SHAFT_RADIUS, SINGLE_TREE } =
    AutoMovieArchetypeCart;
  const { terret } = EQUINE_HARNESS_ESTIMATES;
  const back: number = sumArchetypeTerms([HORSE_BODY.back, d.withersHeight]);
  const side: number = sumArchetypeTerms([HORSE_BODY.section.across, d.girth]);
  const draft: number = sumArchetypeTerms([HORSE_SHOULDER, d.withersHeight]);
  const radius: number = sumArchetypeTerms([0.5, d.wheelDiameter]);
  const floorWidth: number = sumArchetypeTerms([1, d.track], [-0.16]);
  const inner: number = sumArchetypeTerms([1, floorWidth], [-0.1]);
  const seat: number = d.seatHeight;
  const edge: number = 0.15;
  // The tugs hang at the barrel's axis, and the shafts pass either side of it.
  const tug: number = sumArchetypeTerms(
    [1, back],
    [-HORSE_BODY.section.along, d.girth],
  );
  const shaft: number = sumArchetypeTerms([1, side], [SHAFT_RADIUS]);
  const tip: number = sumArchetypeTerms([SINGLE_TREE], [1, d.shaftLength]);
  const coupling: number = sumArchetypeTerms([1, tip], [-EQUINE_SADDLE_BEHIND]);
  const paint = { color: COLORS.paint };
  const wood = { color: COLORS.wood };
  const { parts, connections } = declareBoxes([
    {
      id: "floor",
      size: [floorWidth, 0.04, SINGLE_TREE + 0.3],
      on: placeCart(0, radius, -0.3),
      by: { y: "min", z: "min" },
      ...paint,
    },
    {
      // Standing on the floor's front end, centred on it.
      id: "dash",
      size: [floorWidth, 0.4, 0.03],
      on: { part: "floor", align: { y: "max", z: "max" } },
      by: { y: "min" },
      ...paint,
    },
    {
      id: "seat-box",
      size: [
        floorWidth,
        sumArchetypeTerms([1, seat], [-0.05], [-1, radius]),
        0.4,
      ],
      on: placeCart(0, radius, edge),
      by: { y: "min", z: "max" },
      ...paint,
    },
    {
      id: "cushion",
      size: [inner, 0.05, 0.4],
      on: { part: "seat-box", align: { y: "max" } },
      by: { y: "min" },
      color: COLORS.cloth,
      density: 0.2,
    },
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars([
          ...CART_SIDES.flatMap(({ side: name, sign }): IBarRow[] => [
            {
              id: `shaft-${name}`,
              radius: SHAFT_RADIUS,
              from: placeCart(
                sumArchetypeTerms([sign, shaft]),
                tug,
                SINGLE_TREE,
              ),
              to: placeCart(sumArchetypeTerms([sign, shaft]), tug, tip),
              ...wood,
            },
            {
              id: `strut-${name}`,
              radius: SHAFT_RADIUS,
              // From the floor's front corner to its shaft's rear end.
              from: {
                part: "floor",
                align: { x: sign > 0 ? "max" : "min", y: "max", z: "max" },
                axes: "model",
              },
              to: { part: `shaft-${name}`, align: { y: "min" } },
              ...wood,
            },
          ]),
          {
            id: "bar",
            radius: SHAFT_RADIUS,
            // Across between the two shafts' rear ends.
            from: { part: "shaft-right", align: { y: "min" } },
            to: { part: "shaft-left", align: { y: "min" } },
            ...wood,
          },
          {
            id: "stay",
            radius: SHAFT_RADIUS / 2,
            // From the middle of the bar up to the single tree's middle.
            from: { part: "bar" },
            to: { part: "single-tree" },
            color: COLORS.metal,
          },
          {
            id: "single-tree",
            radius: SHAFT_RADIUS,
            from: placeCart(
              sumArchetypeTerms([-1, side]),
              draft,
              SINGLE_TREE,
            ),
            to: placeCart(side, draft, SINGLE_TREE),
            ...wood,
          },
        ]),
      ],
      connections,
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: placeCart(0, seat, edge),
          depth: 0.4,
          width: inner,
        },
        {
          id: "footboard",
          kind: "surface",
          at: placeCart(
            0,
            sumArchetypeTerms([1, radius], [0.04]),
            (SINGLE_TREE + edge) / 2,
          ),
          width: floorWidth,
          depth: SINGLE_TREE - edge,
        },
        { id: "coupling", kind: "hook", at: placeCart(0, tug, coupling) },
        {
          id: "leftTrace",
          kind: "hook",
          at: { part: "single-tree", align: { y: "max" }, ...UPRIGHT },
        },
        {
          id: "rightTrace",
          kind: "hook",
          at: { part: "single-tree", align: { y: "min" }, ...UPRIGHT },
        },
        ...CART_SIDES.map(
          ({ side: name, sign }) =>
            ({
              id: `${name}LineGrip`,
              kind: "rein",
              symmetry: "round",
              at: {
                ...placeCart(
                  sign * terret.x,
                  sumArchetypeTerms([1, seat], [REST.elbow]),
                  edge + (SINGLE_TREE - edge) / 3,
                ),
                facing: {
                  out: { x: 0, y: 1, z: 0 },
                  along: {
                    to: placeCart(
                      sign * terret.x,
                      sumArchetypeTerms([1, back], [terret.rise]),
                      coupling,
                    ),
                  },
                },
              },
              grip: "power",
              aperture: LINE,
            }) as const,
        ),
      ],
    },
    declareCartWheels({
      track: d.track,
      radius,
      spokes: 12,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
    }),
  ];
}
