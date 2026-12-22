import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareTrayWalls } from "../vehicle-structures/declareTrayWalls";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

/** Authored thickness of the basket's wire panels, metres. */
const WIRE: number = 0.006;

/** Shopping trolley. */
export function createShoppingTrolleyArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShoppingTrolley.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart("trolley", params, drawCart("trolley", params, seed), [declareTrolley()]);
}

/**
 * A basket over a chassis on four castors, joined by an upright under each
 * rear corner, with an arm on each side to the one push bar across its back.
 */
function declareTrolley(): ICartForm {
  const d = {
    handleSpacing: { dimension: "handleSpacing" },
    gripDiameter: { dimension: "gripDiameter" },
    handleHeight: { dimension: "handleHeight" },
    length: { dimension: "length" },
    wheelDiameter: { dimension: "wheelDiameter" },
    width: { dimension: "width" },
  } as const;
  const grip = { operator: "*", left: 0.5, right: d.gripDiameter } as const;
  const wheel = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  const half = { operator: "*", left: 0.5, right: d.handleSpacing } as const;
  const floor = { operator: "+", left: d.wheelDiameter, right: 0.3 } as const;
  const depth = { operator: "-", left: { operator: "-", left: d.handleHeight, right: 0.08 }, right: floor } as const;
  const run = { operator: "-", left: d.length, right: 0.15 } as const;
  const back = { operator: "+", left: { operator: "*", left: -0.5, right: d.length }, right: 0.15 } as const;
  const bar = { operator: "+", left: { operator: "*", left: -0.5, right: d.length }, right: grip } as const;
  const steel = { color: "#8a8d91" };
  // Authored: open wire mesh fills a fifth of its panel.
  const mesh = { color: "#b9bcc0", density: 0.2 };
  const walls = declareTrayWalls<AutoMovieArchetypeCart.Dimension>({
    floor: "basket",
    width: d.width,
    depth: run,
    rise: { operator: "-", left: depth, right: WIRE },
    wall: WIRE,
    finish: mesh,
  });
  const { parts, connections } = declareBoxes<AutoMovieArchetypeCart.Dimension>([
    {
      id: "basket",
      size: [d.width, WIRE, run],
      on: placeCart(0, floor, back),
      by: { y: "min", z: "min" },
      ...mesh,
    },
    {
      id: "chassis",
      size: [d.width, 0.03, run],
      on: placeCart(0, d.wheelDiameter, back),
      by: { y: "min", z: "min" },
      ...steel,
    },
  ]);
  return {
    parts: [
      ...parts,
      ...walls.parts,
      ...declareBars<AutoMovieArchetypeCart.Dimension>([
        ...(["front", "rear"] as const).flatMap((end) =>
          CART_SIDES.map(({ side, sign }): Bind<IBarRow> => {
            // Under the chassis, 50 mm in from its side and 125 mm in from its end.
            const corner: IAutoMovieModelAnchor = {
              part: "chassis",
              align: {
                x: sign > 0 ? "max" : "min",
                y: "min",
                z: end === "front" ? "max" : "min",
              },
              axes: "model",
            };
            const inset = {
              x: -sign * 0.05,
              y: { operator: "*", left: -1, right: wheel } as const,
              z: (end === "front" ? -1 : 1) * 0.125,
            };
            return {
              id: `castor-${end}-${side}`,
              radius: wheel,
              from: {
                ...corner,
                offset: { ...inset, x: inset.x - 0.015 },
              },
              to: { ...corner, offset: { ...inset, x: inset.x + 0.015 } },
              color: "#22262b",
            };
          }),
        ),
        ...CART_SIDES.flatMap(({ side, sign }): Bind<IBarRow>[] => {
          // A bar's width in from the side, on the faces it joins.
          const edge = (
            part: string,
            y: "min" | "max",
            z: "min" | "max",
            ahead: Bind<number>,
          ): Bind<IAutoMovieModelAnchor> => ({
            part,
            align: { x: sign > 0 ? "max" : "min", y, z },
            axes: "model",
            offset: { x: { operator: "*", left: { operator: "*", left: -1, right: sign }, right: grip }, z: ahead },
          });
          return [
            {
              id: `upright-${side}`,
              radius: grip,
              from: edge("chassis", "max", "min", grip),
              to: edge("basket", "min", "min", grip),
              ...steel,
            },
            {
              id: `arm-${side}`,
              radius: grip,
              from: edge(`${side}Wall`, "max", "min", 0),
              to: {
                part: "handle",
                align: { x: sign > 0 ? "max" : "min" },
                axes: "model",
                offset: { x: { operator: "*", left: { operator: "*", left: -1, right: sign }, right: grip } },
              },
              ...steel,
            },
          ];
        }),
        {
          id: "handle",
          radius: grip,
          from: placeCart({ operator: "*", left: -1, right: half }, d.handleHeight, bar),
          to: placeCart(half, d.handleHeight, bar),
          color: "#c0392b",
        },
      ]),
    ],
    connections: [...connections, ...walls.connections],
    sites: [
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: placeCart(0, d.handleHeight, bar),
        grip: "power",
        aperture: d.gripDiameter,
        length: d.handleSpacing,
      },
      ...CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Handle` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: placeCart(
          { operator: "*", left: { operator: "/", left: sign, right: 2 }, right: half },
          d.handleHeight,
          bar,
        ),
        grip: "power" as const,
        aperture: d.gripDiameter,
        length: half,
      })),
      {
        id: "load",
        kind: "surface",
        at: { part: "basket", align: { y: "max" } },
        width: { operator: "-", left: d.width, right: 2 * WIRE },
        depth: { operator: "-", left: run, right: 2 * WIRE },
      },
    ],
  };
}
