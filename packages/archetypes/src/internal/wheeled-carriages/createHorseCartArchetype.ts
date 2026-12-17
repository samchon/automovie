import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeHorseCart } from "../../vehicles/land/AutoMovieArchetypeHorseCart";
import { EQUINE_SADDLE_BEHIND } from "../equine-equipment/EQUINE_SADDLE_BEHIND";
import type { IEquineHarnessPlaces } from "../equine-equipment/IEquineHarnessPlaces";
import { placeEquineHarness } from "../equine-equipment/placeEquineHarness";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_GIRTH } from "../quadruped-anatomy/HORSE_GIRTH";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { boxBetween } from "../vehicle-structures/boxBetween";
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
  // clearance.
  const derived = {
    girth: HORSE_GIRTH * withers,
    ...(values.shaftLength === undefined
      ? { shaftLength: HORSE_BODY.buttock * withers + values.clearance! }
      : {}),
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
 * the horse's tugs, a single tree for the traces and the driving lines' held
 * runs behind the terrets.
 */
function declareHorseCart(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const { COLORS, SHAFT_RADIUS, SINGLE_TREE } = AutoMovieArchetypeCart;
  const horse: IEquineHarnessPlaces = placeEquineHarness({
    body: HORSE_BODY,
    withers: d.withersHeight,
    girth: d.girth,
  });
  const radius: number = d.wheelDiameter / 2;
  const half: number = d.track / 2 - 0.08;
  const seat: number = d.seatHeight;
  const edge: number = 0.15;
  const tug: number = horse.hitch.y;
  // The shafts pass either side of the barrel at its widest.
  const shaft: number = horse.side + SHAFT_RADIUS;
  const tip: number = SINGLE_TREE + d.shaftLength;
  const coupling: number = tip - EQUINE_SADDLE_BEHIND;
  const paint = { color: COLORS.paint };
  const wood = { color: COLORS.wood };
  const across = [-half, half] as const;
  const sitting = [edge - 0.4, edge] as const;
  const { parts, connections } = declareBoxes([
    boxBetween(
      "floor",
      across,
      [radius, radius + 0.04],
      [-0.3, SINGLE_TREE],
      paint,
    ),
    boxBetween(
      "dash",
      across,
      [radius + 0.04, radius + 0.44],
      [SINGLE_TREE - 0.015, SINGLE_TREE + 0.015],
      paint,
    ),
    boxBetween("seat-box", across, [radius, seat - 0.05], sitting, paint),
    boxBetween(
      "cushion",
      [-half + 0.05, half - 0.05],
      [seat - 0.05, seat],
      sitting,
      { color: COLORS.cloth, density: 0.2 },
    ),
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars([
          ...CART_SIDES.flatMap(({ side, sign }): IBarRow[] => [
            {
              id: `shaft-${side}`,
              radius: SHAFT_RADIUS,
              from: placeCart(sign * shaft, tug, SINGLE_TREE),
              to: placeCart(sign * shaft, tug, tip),
              ...wood,
            },
            {
              id: `strut-${side}`,
              radius: SHAFT_RADIUS,
              from: placeCart(sign * half, radius + 0.04, SINGLE_TREE),
              to: placeCart(sign * shaft, tug, SINGLE_TREE),
              ...wood,
            },
          ]),
          {
            id: "bar",
            radius: SHAFT_RADIUS,
            from: placeCart(-shaft, tug, SINGLE_TREE),
            to: placeCart(shaft, tug, SINGLE_TREE),
            ...wood,
          },
          {
            id: "stay",
            radius: SHAFT_RADIUS / 2,
            from: placeCart(0, tug, SINGLE_TREE),
            to: placeCart(0, horse.draft.y, SINGLE_TREE),
            color: COLORS.metal,
          },
          {
            id: "single-tree",
            radius: SHAFT_RADIUS,
            from: placeCart(-horse.draft.x, horse.draft.y, SINGLE_TREE),
            to: placeCart(horse.draft.x, horse.draft.y, SINGLE_TREE),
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
          width: 2 * half - 0.1,
        },
        {
          id: "footboard",
          kind: "surface",
          at: placeCart(0, radius + 0.04, (SINGLE_TREE + edge) / 2),
          width: 2 * half,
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
      ],
    },
    declareCartLines(
      horse,
      coupling,
      { y: seat + AutoMovieArchetypeCart.REST.elbow, z: edge },
      edge + (SINGLE_TREE - edge) / 3,
    ),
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

/**
 * The driving lines' held runs, from each terret back toward the driver's
 * elbows. The driver's hands take them at the station `hand` ahead of the axle,
 * which is an estimate, or at their ends where they are shorter.
 */
function declareCartLines(
  horse: IEquineHarnessPlaces,
  coupling: number,
  rest: Readonly<{ y: number; z: number }>,
  hand: number,
): ICartForm {
  const { bit, ring, terret } = horse;
  // What the bit, the neck strap's ring and the terret take up of the line.
  const run: number =
    AutoMovieArchetypeCart.LINES -
    Math.hypot(ring.x - bit.x, ring.y - bit.y, ring.z - bit.z) -
    Math.hypot(terret.x - ring.x, terret.y - ring.y, terret.z - ring.z);
  const ahead: number = coupling - hand;
  const slope: number = (terret.y - rest.y) / (coupling - rest.z);
  const held: number = Math.min(run, ahead * Math.hypot(1, slope));
  const round = { kind: "rein", symmetry: "round" } as const;
  return {
    parts: [],
    sites: CART_SIDES.flatMap(({ side, sign }) => {
      const x: number = sign * terret.x;
      // `+X` runs forward along the line from `from` to the terret.
      const line = (
        from: IAutoMovieModelAnchor,
        back: number,
      ): IAutoMovieModelAnchor => ({
        ...placeCart(x, terret.y, coupling),
        facing: { along: { from }, out: { x: 0, y: 1, z: 0 } },
        reach: { x: -back },
      });
      return [
        {
          ...round,
          id: `${side}Line` as const,
          at: line(placeCart(0, rest.y, rest.z), run / 2),
          grip: "power" as const,
          aperture: AutoMovieArchetypeCart.LINE,
          length: run,
        },
        {
          ...round,
          id: `${side}LineGrip` as const,
          at: line(placeCart(x, rest.y, rest.z), held),
          grip: "power" as const,
          aperture: AutoMovieArchetypeCart.LINE,
        },
        {
          ...round,
          id: `${side}LineEnd` as const,
          at: line(placeCart(x, rest.y, rest.z), run),
        },
      ];
    }),
  };
}
