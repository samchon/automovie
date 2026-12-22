import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { mul } from "../hobby-geometry/hobbyGeometry";
import { COIN_UNITS } from "./COIN_UNITS";

type Dimension = AutoMovieArchetypeCoin.Dimension;

/** A coin lying flat, its struck rim standing a little above both faces. */
export function createCoinArchetype(
  params: AutoMovieArchetypeCoin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCoin.Affordance, Dimension> {
  const diameter = { dimension: "diameter" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = mul(0.5, diameter);
  const faceRadius = mul(0.44, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "coin",
    name: "coin",
    draw: authoredDraw<Dimension>("coin", COIN_UNITS, params, seed),
    stands: true,
    parts: [
      {
        id: "rim",
        shape: {
          type: "tube",
          segments: 48,
          stations: [
            { y: 0, outer: radius, inner: faceRadius },
            { y: thickness, outer: radius, inner: faceRadius },
          ],
        },
        color: "#c8a24a",
      },
      {
        id: "face",
        shape: {
          type: "tube",
          segments: 48,
          stations: [
            { y: 0, outer: faceRadius },
            { y: mul(0.8, thickness), outer: faceRadius },
          ],
        },
        color: "#d7b566",
      },
    ],
    connections: [placeAt("face", { y: mul(0.1, thickness) }, { y: "min" })],
    sites: [
      {
        id: "edge",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "rim",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: thickness,
      },
      {
        id: "faceObverse",
        kind: "surface",
        direction: "normal",
        at: {
          part: "face",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(2, faceRadius),
        depth: mul(2, faceRadius),
      },
      {
        id: "faceReverse",
        kind: "surface",
        direction: "normal",
        at: {
          part: "face",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(2, faceRadius),
        depth: mul(2, faceRadius),
      },
    ],
    physics: { mass, material: "steel" },
  };
}
