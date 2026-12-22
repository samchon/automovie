import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { JEWELRY_LIMITS } from "./JEWELRY_LIMITS";
import { JEWELRY_UNITS } from "./JEWELRY_UNITS";

type Dimension = AutoMovieArchetypeJewelrySmall.Dimension;

/** The two prongs, each a quarter of the ornament's width off the middle. */
const PRONGS = [
  { id: "leftProng", side: 0.25 },
  { id: "rightProng", side: -0.25 },
] as const;

/**
 * Two prongs that run from inside an ornament at the origin to their tips at
 * `+Z`, the pin lying on the ornament and the tips.
 */
export function createDecorativeHairpin(
  params: AutoMovieArchetypeJewelrySmall.IHairpinParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJewelrySmall.Affordance,
  Dimension
> {
  const length = quantity("length");
  const ornamentDiameter = quantity("ornamentDiameter");
  const tube = scaled(0.5, quantity("wire"));
  const ornament = scaled(0.5, ornamentDiameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "decorativeHairpin",
    name: "decorative hairpin",
    draw: {
      family: "jewelrySmall",
      units: JEWELRY_UNITS,
      seed,
      fixed: params,
      choices: {
        kind: { value: "decorativeHairpin", options: JEWELRY_LIMITS },
      },
      constraints: [
        {
          terms: { ornamentDiameter: 0.5, wire: -2 },
          minimum: 0,
          reason: "The two prongs lie apart behind the ornament.",
        },
        {
          terms: { length: 1, ornamentDiameter: -1 },
          minimum: 0,
          reason: "The prongs reach out of the ornament.",
        },
      ],
    },
    parts: [
      ...PRONGS.map(
        ({
          id,
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id,
          shape: {
            type: "strut",
            radius: tube,
            round: true,
            from: {
              part: null,
              offset: { x: scaled(side, ornamentDiameter), y: ornament },
            },
            to: {
              part: null,
              offset: {
                x: scaled(side, ornamentDiameter),
                y: tube,
                z: length,
              },
            },
          },
          color: "#d4af37",
          surface: "steel",
        }),
      ),
      {
        id: "ornament",
        shape: {
          type: "ellipsoid",
          radii: { x: ornament, y: ornament, z: ornament },
          latitudes: 6,
          longitudes: 12,
        },
        color: "#b14b6c",
        surface: "glass",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: ornament } },
        child: { part: "ornament" },
      },
    ],
    sites: [
      {
        id: "wearHair",
        kind: "socket",
        at: {
          part: null,
          offset: { y: tube, z: length },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "pinchGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "ornament",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: ornamentDiameter,
      },
    ],
    physics: {
      mass: quantity("mass"),
      material: "steel",
      acoustic: "metal",
    },
  };
}
