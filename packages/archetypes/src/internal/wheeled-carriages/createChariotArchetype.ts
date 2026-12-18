import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeChariot } from "../../vehicles/land/AutoMovieArchetypeChariot";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { reachCartPole } from "./reachCartPole";

/** Two-wheeled standing chariot. */
export function createChariotArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeChariot.Dimension
> {
  const dimensions = drawCart("chariot", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareChariot(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ),
  );
}

/** The middle of the axle, standing as the carrier does. */
const AXLE_MIDDLE: IAutoMovieModelAnchor = { part: "axle", axes: "model" };

/**
 * A floor on the axle with a siding round its front, and a pole rising from
 * the axle to the yoke on the horses' withers.
 */
function declareChariot(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const radius: number = sumArchetypeTerms([0.5, d.wheelDiameter]);
  const siding = { color: AutoMovieArchetypeCart.COLORS.paint, density: 0.3 };
  const wood = { color: AutoMovieArchetypeCart.COLORS.wood };
  const { parts, connections } = declareBoxes([
    {
      id: "floor",
      size: [d.floorWidth, 0.03, d.floorDepth],
      // From the axle's middle, forward.
      on: AXLE_MIDDLE,
      by: { y: "min", z: "min" },
      ...wood,
      density: 0.4,
    },
    {
      // Standing on the floor's front end, centred on it.
      id: "siding-front",
      size: [d.floorWidth, d.railHeight, 0.02],
      on: { part: "floor", align: { y: "max", z: "max" } },
      by: { y: "min" },
      ...siding,
    },
    ...CART_SIDES.map(({ side, sign }) => ({
      id: `siding-${side}`,
      size: [0.02, d.railHeight, d.floorDepth] as const,
      on: {
        part: "floor",
        align: { x: sign > 0 ? "max" : "min", y: "max" },
      } as const,
      by: { y: "min" } as const,
      ...siding,
    })),
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars([
          {
            id: "rim",
            radius: 0.015,
            from: { part: "siding-front", align: { x: "min", y: "max" } },
            to: { part: "siding-front", align: { x: "max", y: "max" } },
            ...wood,
          },
          {
            id: "pole",
            radius: 0.028,
            from: AXLE_MIDDLE,
            to: reachCartPole(AXLE_MIDDLE, d.poleLength, d.withersHeight),
            ...wood,
          },
        ]),
      ],
      connections,
      sites: [
        {
          id: "floor",
          kind: "surface",
          at: { part: "floor", align: { y: "max" } },
          width: d.floorWidth,
          depth: d.floorDepth,
        },
        {
          id: "rim",
          kind: "bar",
          symmetry: "round",
          at: { part: "rim", ...UPRIGHT },
          grip: "power",
          aperture: 0.03,
          length: d.floorWidth,
        },
        {
          id: "coupling",
          kind: "hook",
          at: { part: "pole", align: { y: "max" }, ...UPRIGHT },
        },
      ],
    },
    declareCartWheels({
      track: d.track,
      radius,
      spokes: 6,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
    }),
  ];
}
