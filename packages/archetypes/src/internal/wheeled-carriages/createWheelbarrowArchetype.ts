import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeWheelbarrow } from "../../vehicles/land/AutoMovieArchetypeWheelbarrow";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Wheelbarrow. */
export function createWheelbarrowArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWheelbarrow.Affordance,
  AutoMovieArchetypeWheelbarrow.Dimension
> {
  const dimensions = drawCart("wheelbarrow", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(dimensions.value, params.id, [
      declareWheelbarrow(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ]),
  );
}

/** A tray over one front wheel, two legs behind and two handles reaching back. */
function declareWheelbarrow(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm {
  const grip: number = d.gripDiameter / 2;
  const wheel: number = d.wheelDiameter / 2;
  const back: number = -d.length / 2;
  const rear: number = back + AutoMovieArchetypeCart.GRIP;
  const axle: number = d.length / 2 - wheel;
  // The tray's 0.88 m length and 0.3 m depth are authored.
  const tray: number = 0.88;
  const steel = { color: "#8a8d91" };
  const { parts, connections } = declareBoxes([
    {
      id: "tray",
      size: [d.width, 0.3, tray],
      on: placeCart(
        0,
        d.handleHeight - 0.05,
        d.length / 2 - d.wheelDiameter - tray / 2 + 0.2,
      ),
      color: "#4f7f5a",
      density: 0.2,
    },
  ]);
  return {
    parts: [
      ...parts,
      ...declareBars([
        {
          id: "wheel",
          radius: wheel,
          from: placeCart(-0.04, wheel, axle),
          to: placeCart(0.04, wheel, axle),
          color: "#22262b",
          surface: "rubber",
        },
        ...CART_SIDES.flatMap(({ side, sign }): IBarRow[] => {
          const x: number = (sign * d.handleSpacing) / 2;
          return [
            {
              id: `shaft-${side}`,
              radius: grip,
              from: placeCart(x, d.handleHeight, rear),
              to: placeCart(sign * 0.08, wheel, axle),
              ...steel,
            },
            {
              id: `grip-${side}`,
              radius: grip,
              from: placeCart(x, d.handleHeight, back),
              to: placeCart(x, d.handleHeight, rear),
              color: "#22262b",
            },
            {
              id: `leg-${side}`,
              radius: 0.015,
              from: placeCart(x * 0.8, 0, -0.1),
              to: placeCart(x * 0.8, d.handleHeight - 0.2, -0.1),
              ...steel,
            },
          ];
        }),
      ]),
    ],
    connections,
    sites: [
      ...CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Handle` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          ...placeCart(
            (sign * d.handleSpacing) / 2,
            d.handleHeight,
            back + AutoMovieArchetypeCart.GRIP / 2,
          ),
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: d.gripDiameter,
        length: AutoMovieArchetypeCart.GRIP,
      })),
      {
        id: "load",
        kind: "surface",
        at: { part: "tray", align: { y: "min" } },
        width: d.width,
        depth: tray,
      },
    ],
  };
}
