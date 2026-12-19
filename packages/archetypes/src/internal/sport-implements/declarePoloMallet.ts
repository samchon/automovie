import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { POLO_MALLET_CANE } from "./POLO_MALLET_CANE";
import { POLO_MALLET_GRIP_LENGTH } from "./POLO_MALLET_GRIP_LENGTH";
import { POLO_MALLET_SLING } from "./POLO_MALLET_SLING";

/**
 * A cigar-shaped head lying across the foot of a cane, with a wrapped grip and
 * a wrist sling at the top.
 */
export function declarePoloMallet(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePoloMallet.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoloMallet.Affordance,
  AutoMovieArchetypePoloMallet.Dimension
> {
  const { length, headLength, headDiameter, gripDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypePoloMallet.Dimension, number>
    >;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { headDiameter: 1 } }] },
    { headDiameter },
  );
  const end: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { headLength: 1 } },
        { factor: -0.5, powers: { headDiameter: 1 } },
      ],
    },
    { headLength, headDiameter },
  );
  const start: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: -0.5, powers: { headLength: 1 } },
        { factor: 0.5, powers: { headDiameter: 1 } },
      ],
    },
    { headLength, headDiameter },
  );
  const cane: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -POLO_MALLET_GRIP_LENGTH },
      ],
    },
    { length },
  );
  const wrapped: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { gripDiameter: 1 } }] },
    { gripDiameter },
  );
  const held = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  };
  return {
    id,
    name: "poloMallet",
    dimensions,
    parts: [
      {
        id: "head",
        color: "#d9c7a0",
        density: 1.2,
        shape: {
          type: "strut",
          radius,
          round: true,
          from: { part: null, offset: { x: start, y: radius } },
          to: { part: null, offset: { x: end, y: radius } },
        },
      },
      {
        id: "shaft",
        color: "#c8a86b",
        shape: {
          type: "strut",
          radius: POLO_MALLET_CANE / 2,
          // Up from the top of the head's middle.
          from: { part: "head", axes: "model", offset: { y: radius } },
          to: { part: null, offset: { y: cane } },
        },
      },
      {
        id: "grip",
        color: "#2b2622",
        shape: {
          type: "strut",
          radius: wrapped,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        // A square loop hanging by one corner.
        id: "sling",
        color: "#4a3b2a",
        shape: {
          type: "path",
          radius: 0.004,
          closed: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: POLO_MALLET_SLING / 2, y: -POLO_MALLET_SLING / 2, z: 0 },
            { x: 0, y: -POLO_MALLET_SLING, z: 0 },
            { x: -POLO_MALLET_SLING / 2, y: -POLO_MALLET_SLING / 2, z: 0 },
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: "grip", align: { y: "max" } },
        child: { part: "sling" },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "grip", axes: "model", facing: held },
        grip: "power",
        aperture: gripDiameter,
        length: POLO_MALLET_GRIP_LENGTH,
      },
      {
        id: "sling",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "sling",
          offset: { y: -POLO_MALLET_SLING / 2 },
          facing: held,
        },
        grip: "power",
        aperture: POLO_MALLET_SLING,
        length: POLO_MALLET_SLING,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          axes: "model",
          offset: { z: radius },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headLength,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
