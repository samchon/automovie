import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartBody } from "./ICartBody";

type Dimension = AutoMovieArchetypeCart.Dimension;

/**
 * A floor to stand on ahead of the axle, open behind, with a siding round its front
 * and sides and a rim along its top.
 *
 * @param axle The part of the axle under the floor's rear end.
 */
export function declareCartPlatform(axle: string): ICartBody {
  const depth = quantity<Dimension>("floorDepth");
  const width = quantity<Dimension>("floorWidth");
  const rise = quantity<Dimension>("railHeight");
  const thick = quantity<Dimension>("siding");
  const rail = quantity<Dimension>("railDiameter");
  // Leather over bent wood.
  const siding = { color: "paint", density: MATERIAL_DENSITIES.leather };
  const wood = { color: "wood", density: MATERIAL_DENSITIES.ash };
  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "floor",
      size: [width, quantity<Dimension>("floorBoard"), depth],
      // From the axle's middle, forward.
      on: { part: axle, ...UPRIGHT },
      by: { y: "min", z: "min" },
      ...wood,
    },
    {
      // Standing on the floor's front end, centred on it.
      id: "siding-front",
      size: [width, rise, thick],
      on: { part: "floor", align: { y: "max", z: "max" } },
      by: { y: "min" },
      ...siding,
    },
    ...CART_SIDES.map(({ side, sign }) => ({
      id: `siding-${side}`,
      size: [thick, rise, depth] as const,
      on: { part: "floor", align: { x: sign > 0 ? "max" : "min", y: "max" } } as const,
      by: { y: "min" } as const,
      ...siding,
    })),
  ]);
  return {
    form: {
      parts: [
        ...parts,
        ...declareBars<Dimension>([
          {
            id: "rim",
            radius: scaled(0.5, rail),
            from: { part: "siding-front", align: { x: "min", y: "max" } },
            to: { part: "siding-front", align: { x: "max", y: "max" } },
            ...wood,
          },
        ]),
      ],
      fits: [
        {
          parts: [axle, "floor"],
          depth: scaled(0.5, quantity<Dimension>("axleDiameter")),
        },
        {
          parts: ["siding-front", "siding-left", "siding-right"],
          depth: scaled(0.5, thick),
        },
        {
          parts: ["rim", "siding-front", "siding-left", "siding-right"],
          depth: scaled(0.5, rail),
        },
      ],
      connections,
      sites: [
        {
          id: "inside",
          at: { part: "floor", align: { y: "max" } },
          width,
          depth,
        },
        {
          id: "edge",
          symmetry: "round",
          at: { part: "rim", ...UPRIGHT },
          aperture: rail,
          length: width,
        },
      ],
    },
    floor: "floor",
    // The siding stands on the floor's edges, half of it outside them.
    half: { floorWidth: 0.5, siding: 0.5 },
    front: { floorDepth: 1, siding: 0.5 },
    under: { wheelDiameter: 0.5 },
    bolster: width,
    beside: ["floor", "siding-left", "siding-right", "siding-front"],
    over: ["floor", "siding-front"],
    constraints: [],
  };
}
