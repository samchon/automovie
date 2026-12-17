import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeShoppingTrolley } from "../../vehicles/land/AutoMovieArchetypeShoppingTrolley";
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
  const grip: number = d.gripDiameter / 2;
  const wheel: number = d.wheelDiameter / 2;
  const half: number = d.width / 2;
  const floor: number = d.wheelDiameter + 0.3;
  const rim: number = d.handleHeight - 0.08;
  const back: number = -d.length / 2 + 0.15;
  const bar: number = -d.length / 2 + grip;
  const steel = { color: "#8a8d91" };
  const { parts, connections } = declareBoxes([
    {
      id: "basket",
      size: [2 * half, rim - floor, d.length - 0.15],
      on: placeCart(0, floor, back),
      by: { y: "min", z: "min" },
      color: "#b9bcc0",
      density: 0.1,
    },
    {
      id: "chassis",
      size: [2 * half, 0.03, d.length - 0.15],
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
            const x: number = sign * (half - 0.05);
            const z: number =
              (end === "front" ? 1 : -1) * (d.length / 2 - 0.2) + 0.075;
            return {
              id: `castor-${end}-${side}`,
              radius: wheel,
              from: placeCart(x - 0.015, wheel, z),
              to: placeCart(x + 0.015, wheel, z),
              color: "#22262b",
            };
          }),
        ),
        ...CART_SIDES.flatMap(({ side, sign }): IBarRow[] => {
          const x: number = sign * (half - grip);
          return [
            {
              id: `upright-${side}`,
              radius: grip,
              from: placeCart(x, d.wheelDiameter + 0.03, back + grip),
              to: placeCart(x, floor, back + grip),
              ...steel,
            },
            {
              id: `arm-${side}`,
              radius: grip,
              from: placeCart(x, rim, back),
              to: placeCart(x, d.handleHeight, bar),
              ...steel,
            },
          ];
        }),
        {
          id: "handle",
          radius: grip,
          from: placeCart(-half, d.handleHeight, bar),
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
        at: placeCart((sign * half) / 2, d.handleHeight, bar),
        grip: "power" as const,
        aperture: d.gripDiameter,
        length: half,
      })),
      {
        id: "load",
        kind: "surface",
        at: { part: "basket", align: { y: "min" } },
        width: d.width,
        depth: d.length - 0.15,
      },
    ],
  };
}
