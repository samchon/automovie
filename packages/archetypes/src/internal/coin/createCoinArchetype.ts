import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { COIN_BUILD } from "./COIN_BUILD";
import { COIN_COLORS } from "./COIN_COLORS";
import { COIN_UNITS } from "./COIN_UNITS";

/** A coin lying flat, its struck rim standing a little above both faces. */
export function createCoinArchetype(
  params: AutoMovieArchetypeCoin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCoin.Affordance, Dimension> {
  const diameter = quantity<Dimension>("diameter");
  const thickness = quantity<Dimension>("thickness");
  const radius = scaled(0.5, diameter);
  const { face, relief, edge } = { ...COIN_BUILD, ...params.build };
  const colors = { ...COIN_COLORS, ...params.colors };
  const faceRadius = scaled(scaled<never>(0.5, face), diameter);
  const lip = scaled(scaled<never>(0.5, difference<never>(1, edge.inset)), diameter);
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
          stations: [
            { y: 0, outer: lip, inner: faceRadius },
            {
              y: scaled(edge.height, thickness),
              outer: radius,
              inner: faceRadius,
            },
            {
              y: scaled(difference<never>(1, edge.height), thickness),
              outer: radius,
              inner: faceRadius,
            },
            { y: thickness, outer: lip, inner: faceRadius },
          ],
        },
        color: colors.rim,
      },
      {
        id: "face",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: faceRadius },
            { y: scaled(difference<never>(1, scaled<never>(2, relief)), thickness), outer: faceRadius },
          ],
        },
        color: colors.face,
      },
    ],
    connections: [placeAt("face", { y: scaled(relief, thickness) })],
    sites: touching([
      {
        id: "edge",
        symmetry: "round",
        at: {
          part: "rim",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter,
        length: thickness,
      },
      {
        id: "faceObverse",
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
