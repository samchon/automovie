import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeChariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_COLORS } from "./CART_COLORS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { reachCartPole } from "./reachCartPole";

/** Two-wheeled standing chariot. */
export function createChariotArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChariot.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    "chariot",
    params,
    drawCart("chariot", params, seed),
    declareChariot(params.spokes ?? 6),
  );
}

/** The middle of the axle, standing as the carrier does. */
const AXLE_MIDDLE: IAutoMovieModelAnchor = { part: "axle", axes: "model" };

/**
 * A floor on the axle with a siding round its front, and a pole rising from
 * the axle to the yoke on the horses' withers.
 */
function declareChariot(spokes: number): ICartForm[] {
  const d = {
    floorDepth: { dimension: "floorDepth" },
    floorWidth: { dimension: "floorWidth" },
    poleLength: { dimension: "poleLength" },
    railHeight: { dimension: "railHeight" },
    track: { dimension: "track" },
    wheelDiameter: { dimension: "wheelDiameter" },
    withersHeight: { dimension: "withersHeight" },
  } as const;
  const radius = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  // Leather over bent wood.
  const siding = {
    color: CART_COLORS.paint,
    density: MATERIAL_DENSITIES.leather,
  };
  const wood = { color: CART_COLORS.wood, density: MATERIAL_DENSITIES.ash };
  const { parts, connections } = declareBoxes<AutoMovieArchetypeCart.Dimension>([
    {
      id: "floor",
      size: [d.floorWidth, 0.03, d.floorDepth],
      // From the axle's middle, forward.
      on: { ...AXLE_MIDDLE, ...UPRIGHT },
      by: { y: "min", z: "min" },
      ...wood,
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
        ...declareBars<AutoMovieArchetypeCart.Dimension>([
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
          id: "edge",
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
      spokes,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
      strength: FREE_AXLE,
    }),
  ];
}
