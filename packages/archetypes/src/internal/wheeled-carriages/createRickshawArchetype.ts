import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeRickshaw } from "../../models/vehicles/land/AutoMovieArchetypeRickshaw";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareFoldingHood } from "../vehicle-structures/declareFoldingHood";
import { CART_COLORS } from "./CART_COLORS";
import { CART_RICKSHAW_FOOTBOARD } from "./CART_RICKSHAW_FOOTBOARD";
import { CART_RICKSHAW_SEAT_WIDTH } from "./CART_RICKSHAW_SEAT_WIDTH";
import { CART_SHAFT_RADIUS } from "./CART_SHAFT_RADIUS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Pedestrian-drawn rickshaw. */
export function createRickshawArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRickshaw.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    "rickshaw",
    params,
    drawCart("rickshaw", params, seed),
    declareRickshaw(params.spokes ?? 12, params.hood),
  );
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

/** How much wider than the seat the hood is, authored, metres. */
const HOOD_ROOM: number = 0.1;

/**
 * A seat over the axle, a footboard ahead of it and two shafts reaching
 * forward to the runner's hands.
 */
function declareRickshaw(
  spokes: number,
  hood: AutoMovieArchetypeCart.IHood | undefined,
): ICartForm[] {
  const d = {
    gripHeight: { dimension: "gripHeight" },
    gripLength: { dimension: "gripLength" },
    length: { dimension: "length" },
    seatHeight: { dimension: "seatHeight" },
    shaftSpacing: { dimension: "shaftSpacing" },
    wheelDiameter: { dimension: "wheelDiameter" },
    width: { dimension: "width" },
  } as const;
  const radius = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  const half: number = CART_RICKSHAW_SEAT_WIDTH / 2;
  const seat = d.seatHeight;
  const front: number = 0.2;
  const board: number = front + CART_RICKSHAW_FOOTBOARD;
  const tip = { operator: "-", left: d.length, right: radius } as const;
  const hold = {
    operator: "-",
    left: tip,
    right: { operator: "*", left: 0.5, right: d.gripLength },
  } as const;
  const shaftAt = (sign: number) =>
    ({ operator: "*", left: sign / 2, right: d.shaftSpacing }) as const;
  // The seat box runs from the floor's line up to under the cushion.
  const box = {
    operator: "-",
    left: { operator: "-", left: seat, right: 0.05 },
    right: radius,
  } as const;
  const footing = { operator: "+", left: radius, right: 0.04 } as const;
  const paint = { color: CART_COLORS.paint, density: MATERIAL_DENSITIES.pine };
  const wood = { color: CART_COLORS.wood, density: MATERIAL_DENSITIES.ash };
  const cloth = {
    color: CART_COLORS.cloth,
    density: MATERIAL_DENSITIES.foamRubber,
  };
  // It turns about a line over the seat's rear edge and folds down behind it.
  const cover = declareFoldingHood<AutoMovieArchetypeCart.Dimension>(
    hood,
    {
      ...placeCart(0, { operator: "+", left: seat, right: hood?.height ?? 0 }, front - 0.45),
      facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    2 * half + HOOD_ROOM,
    CART_COLORS.metal,
  );
  const { parts, connections } = declareBoxes<AutoMovieArchetypeCart.Dimension>([
    {
      id: "floor",
      size: [2 * half, 0.04, board + 0.25],
      on: placeCart(0, radius, -0.25),
      by: { y: "min", z: "min" },
      ...paint,
    },
    {
      id: "seat-box",
      size: [2 * half, box, 0.45],
      on: placeCart(0, radius, front),
      by: { y: "min", z: "max" },
      ...paint,
    },
    {
      id: "cushion",
      size: [2 * half, 0.05, 0.45],
      on: { part: "seat-box", align: { y: "max" } },
      by: { y: "min" },
      ...cloth,
    },
    {
      // Standing behind the cushion.
      id: "backrest",
      size: [2 * half, 0.45, 0.05],
      on: { part: "cushion", align: { y: "max", z: "min" } },
      by: { y: "min", z: "max" },
      ...cloth,
    },
  ]);
  return [
    {
      parts: [
        ...parts,
        ...cover.parts,
        ...declareBars<AutoMovieArchetypeCart.Dimension>(
          CART_SIDES.flatMap(({ side, sign }): Bind<IBarRow>[] => {
            const x = shaftAt(sign);
            return [
              {
                id: `shaft-${side}`,
                radius: CART_SHAFT_RADIUS,
                from: placeCart(x, d.gripHeight, board),
                to: placeCart(x, d.gripHeight, tip),
                ...wood,
              },
              {
                id: `strut-${side}`,
                radius: CART_SHAFT_RADIUS,
                // From the floor's front corner to its shaft's rear end.
                from: {
                  part: "floor",
                  align: { x: sign > 0 ? "max" : "min", y: "max", z: "max" },
                  axes: "model",
                },
                to: { part: `shaft-${side}`, align: { y: "min" } },
                ...wood,
              },
            ];
          }),
        ),
      ],
      connections: [...connections, ...cover.connections],
      joints: cover.joints,
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: placeCart(0, seat, front),
          depth: 0.45,
          width: 2 * half,
          back: 0.45,
        },
        {
          id: "footboard",
          kind: "surface",
          at: placeCart(0, footing, (front + board) / 2),
          width: 2 * half,
          depth: board - front,
        },
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}Shaft` as const,
          kind: "handle" as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(shaftAt(sign), d.gripHeight, hold),
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "power" as const,
          aperture: 2 * CART_SHAFT_RADIUS,
          length: d.gripLength,
        })),
        { id: "coupling", kind: "hook", at: placeCart(0, d.gripHeight, hold) },
      ],
    },
    declareCartWheels({
      // The width runs over the tyres.
      track: { operator: "-", left: d.width, right: { dimension: "wheelWidth" } },
      radius,
      spokes,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
      strength: FREE_AXLE,
    }),
  ];
}
