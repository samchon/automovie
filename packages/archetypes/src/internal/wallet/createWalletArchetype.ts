import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { mul } from "../hobby-geometry/hobbyGeometry";
import { WALLET_UNITS } from "./WALLET_UNITS";

type Dimension = AutoMovieArchetypeWallet.Dimension;

/** Greatest opening of the fold, degrees; authored, not measured. */
const FOLD = 175;

/**
 * A bi-fold wallet lying closed, its spine on `-X`; the upper leaf turns open
 * about the spine. A card pocket lies on the inner face of the lower leaf.
 */
export function createWalletArchetype(
  params: AutoMovieArchetypeWallet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWallet.Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const leaf = mul(0.45, thickness);
  const upperBase = mul(0.55, thickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wallet",
    name: "bi-fold wallet",
    draw: authoredDraw<Dimension>("wallet", WALLET_UNITS, params, seed),
    stands: true,
    parts: [
      boxPart("lowerLeaf", width, leaf, height, "#5a3a22"),
      boxPart("cardPocket", mul(0.4, width), mul(0.1, thickness), mul(0.6, height), "#6b4729"),
      boxPart("upperLeaf", width, leaf, height, "#5a3a22"),
    ],
    connections: [
      placeAt("lowerLeaf", { y: 0 }, { y: "min" }),
      placeAt("cardPocket", { x: mul(0.2, width), y: leaf }, { y: "min" }),
      placeAt("upperLeaf", { y: upperBase }, { y: "min" }),
    ],
    joints: [
      {
        id: "foldHinge",
        kind: "hinge",
        at: {
          part: "upperLeaf",
          align: { x: "min", y: "min" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: FOLD,
        carries: ["upperLeaf"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "spine",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lowerLeaf",
          align: { x: "min", y: "max" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: thickness,
        length: height,
      },
      {
        id: "flapLeft",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lowerLeaf",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: leaf,
        length: height,
      },
      {
        id: "flapRight",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "upperLeaf",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: leaf,
        length: height,
      },
      {
        id: "billSlot",
        kind: "socket",
        at: {
          part: "lowerLeaf",
          align: { y: "max" },
          offset: { x: mul(-0.25, width) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "cardSlot",
        kind: "socket",
        at: {
          part: "cardPocket",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "leather" },
  };
}
