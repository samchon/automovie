import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { COIN_BUILD } from "./COIN_BUILD";
import { COIN_UNITS } from "./COIN_UNITS";

/** A coin lying flat, its struck rim standing a little above both faces. */
export function createCoinArchetype(
  params: AutoMovieArchetypeCoin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCoin.Affordance, Dimension> {
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled(0.5, diameter);
  const { face, relief, edge, rimColor, faceColor } = {
    ...COIN_BUILD,
    ...params.build,
  };
  const faceRadius = scaled(face / 2, diameter);
  const lip = scaled((1 - edge.inset) / 2, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "coin",
    name: "coin",
    draw: authoredDraw<Dimension>("coin", COIN_UNITS, params, seed, [
      {
        terms: { diameter: 0.5, thickness: -1 },
        minimum: 0,
        reason: "A coin lies flat, more than twice as wide as it is thick.",
      },
    ]),
    stands: true,
    parts: [
      {
        id: "rim",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: lip, inner: faceRadius },
            {
              y: scaled(edge.height, thickness),
              outer: radius,
              inner: faceRadius,
            },
            {
              y: scaled(1 - edge.height, thickness),
              outer: radius,
              inner: faceRadius,
            },
            { y: thickness, outer: lip, inner: faceRadius },
          ],
        },
        color: rimColor,
      },
      {
        id: "face",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: faceRadius },
            { y: scaled(1 - 2 * relief, thickness), outer: faceRadius },
          ],
        },
        color: faceColor,
      },
    ],
    connections: [placeAt("face", { y: scaled(relief, thickness) })],
    sites: touching([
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
        width: scaled(2, faceRadius),
        depth: scaled(2, faceRadius),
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
        width: scaled(2, faceRadius),
        depth: scaled(2, faceRadius),
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}

type Dimension = AutoMovieArchetypeCoin.Dimension;
