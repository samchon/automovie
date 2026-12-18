import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeShoppingTrolley } from "../../vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Shopping trolley. */
export function createShoppingTrolleyArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShoppingTrolley.Affordance,
  AutoMovieArchetypeShoppingTrolley.Dimension
> {
  const dimensions = drawCart("trolley", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(dimensions.value, params.id, [
      declareTrolley(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ]),
  );
}

/**
 * A basket over a chassis on four castors, joined by an upright under each
 * rear corner, with an arm on each side to the one push bar across its back.
 */
function declareTrolley(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm {
  const grip: number = sumArchetypeTerms([0.5, d.gripDiameter]);
  const wheel: number = sumArchetypeTerms([0.5, d.wheelDiameter]);
  const half: number = sumArchetypeTerms([0.5, d.width]);
  const floor: number = sumArchetypeTerms([1, d.wheelDiameter], [0.3]);
  const depth: number = sumArchetypeTerms(
    [1, d.handleHeight],
    [-0.08],
    [-1, floor],
  );
  const run: number = sumArchetypeTerms([1, d.length], [-0.15]);
  const back: number = sumArchetypeTerms([-0.5, d.length], [0.15]);
  const bar: number = sumArchetypeTerms([-0.5, d.length], [1, grip]);
  const steel = { color: "#8a8d91" };
  const { parts, connections } = declareBoxes([
    {
      id: "basket",
      size: [d.width, depth, run],
      on: placeCart(0, floor, back),
      by: { y: "min", z: "min" },
      color: "#b9bcc0",
      density: 0.1,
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
      ...declareBars([
        ...(["front", "rear"] as const).flatMap((end) =>
          CART_SIDES.map(({ side, sign }): IBarRow => {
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
              y: sumArchetypeTerms([-1, wheel]),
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
        ...CART_SIDES.flatMap(({ side, sign }): IBarRow[] => {
          // A bar's width in from the side, on the faces it joins.
          const edge = (
            part: string,
            y: "min" | "max",
            z: "min" | "max",
            ahead: number,
          ): IAutoMovieModelAnchor => ({
            part,
            align: { x: sign > 0 ? "max" : "min", y, z },
            axes: "model",
            offset: { x: sumArchetypeTerms([-sign, grip]), z: ahead },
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
              from: edge("basket", "max", "min", 0),
              to: {
                part: "handle",
                align: { x: sign > 0 ? "max" : "min" },
                axes: "model",
                offset: { x: sumArchetypeTerms([-sign, grip]) },
              },
              ...steel,
            },
          ];
        }),
        {
          id: "handle",
          radius: grip,
          from: placeCart(sumArchetypeTerms([-1, half]), d.handleHeight, bar),
          to: placeCart(half, d.handleHeight, bar),
          color: "#c0392b",
        },
      ]),
    ],
    connections,
    sites: [
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: placeCart(0, d.handleHeight, bar),
        grip: "power",
        aperture: d.gripDiameter,
        length: d.width,
      },
      ...CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Handle` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: placeCart(
          sumArchetypeTerms([sign / 2, half]),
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
        at: { part: "basket", align: { y: "min" } },
        width: d.width,
        depth: run,
      },
    ],
  };
}
