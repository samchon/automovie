import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeHorseCart } from "../../models/vehicles/land/AutoMovieArchetypeHorseCart";
import { EQUINE_HARNESS_ESTIMATES } from "../equine-equipment/EQUINE_HARNESS_ESTIMATES";
import { EQUINE_SADDLE_BEHIND } from "../equine-equipment/EQUINE_SADDLE_BEHIND";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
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

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

/** Horse-drawn two-wheeled cart. */
export function createHorseCartArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHorseCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart("cart", params, drawCart("cart", params, seed), declareHorseCart());
}

/**
 * A body on the axle with a seat over it, two shafts reaching forward level at
 * the horse's tugs, and a single tree as wide as the barrel, level with the
 * points of shoulder, for the traces. The driving lines' grips stand at elbow
 * height above the seat, a third of the way from it to the single tree, which
 * is an estimate.
 */
function declareHorseCart(): ICartForm[] {
  const d = {
    girth: { dimension: "girth" },
    seatHeight: { dimension: "seatHeight" },
    shaftLength: { dimension: "shaftLength" },
    track: { dimension: "track" },
    wheelDiameter: { dimension: "wheelDiameter" },
    withersHeight: { dimension: "withersHeight" },
  } as const;
  const { COLORS, LINE, REST, SHAFT_RADIUS, SINGLE_TREE } =
    AutoMovieArchetypeCart;
  const { terret } = EQUINE_HARNESS_ESTIMATES;
  const back = { operator: "*", left: HORSE_BODY.back, right: d.withersHeight } as const;
  const side = { operator: "*", left: HORSE_BODY.section.across, right: d.girth } as const;
  const draft = { operator: "*", left: HORSE_SHOULDER, right: d.withersHeight } as const;
  const radius = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  const floorWidth = { operator: "-", left: d.track, right: 0.16 } as const;
  const inner = { operator: "-", left: floorWidth, right: 0.1 } as const;
  const seat = d.seatHeight;
  const edge: number = 0.15;
  // The tugs hang at the barrel's axis, and the shafts pass either side of it.
  const tug = { operator: "-", left: back, right: { operator: "*", left: HORSE_BODY.section.along, right: d.girth } } as const;
  const shaft = { operator: "+", left: side, right: SHAFT_RADIUS } as const;
  const tip = { operator: "+", left: SINGLE_TREE, right: d.shaftLength } as const;
  const coupling = { operator: "-", left: tip, right: EQUINE_SADDLE_BEHIND } as const;
  const paint = { color: COLORS.paint };
  const wood = { color: COLORS.wood };
  const { parts, connections } = declareBoxes<AutoMovieArchetypeCart.Dimension>([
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
      color: COLORS.cloth,
      density: 0.2,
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
              radius: SHAFT_RADIUS,
              from: placeCart(
                { operator: "*", left: sign, right: shaft },
                tug,
                SINGLE_TREE,
              ),
              to: placeCart({ operator: "*", left: sign, right: shaft }, tug, tip),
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
              { operator: "*", left: -1, right: side },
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
            { operator: "+", left: radius, right: 0.04 },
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
                  { operator: "+", left: seat, right: REST.elbow },
                  edge + (SINGLE_TREE - edge) / 3,
                ),
                facing: {
                  out: { x: 0, y: 1, z: 0 },
                  along: {
                    to: placeCart(
                      sign * terret.x,
                      { operator: "+", left: back, right: terret.rise },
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
