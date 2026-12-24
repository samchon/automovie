import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeHorseCart } from "../../models/vehicles/land/AutoMovieArchetypeHorseCart";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_COLORS } from "./CART_COLORS";
import { CART_LINE } from "./CART_LINE";
import { CART_SHAFT_RADIUS } from "./CART_SHAFT_RADIUS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Horse-drawn two-wheeled cart. */
export function createHorseCartArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHorseCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    "cart",
    params,
    drawCart("cart", params, seed),
    declareHorseCart(params.spokes ?? 12),
  );
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

/**
 * A body on the axle with a seat over it, two shafts reaching forward level at
 * the horse's tugs, and a single tree as wide as the barrel, level with the
 * points of shoulder, for the traces. The driver holds the lines at the measured grip stations.
 */
function declareHorseCart(spokes: number): ICartForm[] {
  const d = {
    girth: { dimension: "girth" },
    seatHeight: { dimension: "seatHeight" },
    shaftLength: { dimension: "shaftLength" },
    track: { dimension: "track" },
    wheelDiameter: { dimension: "wheelDiameter" },
    saddleBehind: { dimension: "saddleBehind" },
    terretX: { dimension: "terretX" },
    terretHeight: { dimension: "terretHeight" },
    tugHeight: { dimension: "tugHeight" },
    draftHeight: { dimension: "draftHeight" },
    buttockLength: { dimension: "buttockLength" },
    halfWidthPerGirth: { dimension: "halfWidthPerGirth" },
    lineGripHeight: { dimension: "lineGripHeight" },
    lineGripAhead: { dimension: "lineGripAhead" },
    singleTreeAhead: { dimension: "singleTreeAhead" },
  } as const;
  const tree = d.singleTreeAhead;
  const side = {
    operator: "*",
    left: d.halfWidthPerGirth,
    right: d.girth,
  } as const;
  const draft = d.draftHeight;
  const radius = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  // Between the wheels' hubs, 5 mm free of each.
  const floorWidth = {
    operator: "-",
    left: { operator: "-", left: d.track, right: { dimension: "hubLength" } },
    right: 0.01,
  } as const;
  const inner = { operator: "-", left: floorWidth, right: 0.1 } as const;
  const seat = d.seatHeight;
  const edge: number = 0.15;
  const tug = d.tugHeight;
  const shaft = {
    operator: "+",
    left: side,
    right: CART_SHAFT_RADIUS,
  } as const;
  const tip = { operator: "+", left: tree, right: d.shaftLength } as const;
  const coupling = { operator: "-", left: tip, right: d.saddleBehind } as const;
  const paint = { color: CART_COLORS.paint, density: MATERIAL_DENSITIES.pine };
  const wood = { color: CART_COLORS.wood, density: MATERIAL_DENSITIES.ash };
  const { parts, connections } = declareBoxes<AutoMovieArchetypeCart.Dimension>([
    {
      id: "floor",
      size: [floorWidth, 0.04, { operator: "+", left: tree, right: 0.3 }],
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
        { operator: "-", left: { operator: "-", left: seat, right: 0.05 }, right: radius },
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
      color: CART_COLORS.cloth,
      density: MATERIAL_DENSITIES.foamRubber,
    },
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars<AutoMovieArchetypeCart.Dimension>([
          ...CART_SIDES.flatMap(({ side: name, sign }): Bind<IBarRow>[] => [
            {
              id: `shaft-${name}`,
              radius: CART_SHAFT_RADIUS,
              from: placeCart(
                { operator: "*", left: sign, right: shaft },
                tug,
                tree,
              ),
              to: placeCart({ operator: "*", left: sign, right: shaft }, tug, tip),
              ...wood,
            },
            {
              id: `strut-${name}`,
              radius: CART_SHAFT_RADIUS,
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
            radius: CART_SHAFT_RADIUS,
            // Across between the two shafts' rear ends.
            from: { part: "shaft-right", align: { y: "min" } },
            to: { part: "shaft-left", align: { y: "min" } },
            ...wood,
          },
          {
            id: "stay",
            radius: CART_SHAFT_RADIUS / 2,
            // From the middle of the bar up to the single tree's middle.
            from: { part: "bar" },
            to: { part: "single-tree" },
            color: CART_COLORS.metal,
            density: MATERIAL_DENSITIES.wroughtIron,
          },
          {
            id: "single-tree",
            radius: CART_SHAFT_RADIUS,
            from: placeCart(
              { operator: "*", left: -1, right: side },
              draft,
              tree,
            ),
            to: placeCart(side, draft, tree),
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
            { operator: "+", left: radius, right: 0.04 },
            { operator: "*", left: 0.5, right: { operator: "+", left: tree, right: edge } },
          ),
          width: floorWidth,
          depth: { operator: "-", left: tree, right: edge },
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
                  { operator: "*", left: sign, right: d.terretX },
                  d.lineGripHeight,
                  d.lineGripAhead,
                ),
                facing: {
                  out: { x: 0, y: 1, z: 0 },
                  along: {
                    to: placeCart(
                      { operator: "*", left: sign, right: d.terretX },
                      d.terretHeight,
                      coupling,
                    ),
                  },
                },
              },
              grip: "power",
              aperture: CART_LINE,
            }) as const,
        ),
      ],
    },
    declareCartWheels({
      track: d.track,
      radius,
      spokes,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
      strength: FREE_AXLE,
    }),
  ];
}
