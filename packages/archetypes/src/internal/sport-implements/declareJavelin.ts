import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_CORD } from "./JAVELIN_CORD";
import { JAVELIN_CORD_WIDTH } from "./JAVELIN_CORD_WIDTH";

/**
 * A shaft standing on its point, with a cord grip about its centre of gravity.
 * The shaft lies in two lengths that meet there, so the whole balances where
 * the rule places it. The cord weighs nothing, its mass unread.
 */
export function declareJavelin(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeJavelin.Dimension,
    { kind: AutoMovieArchetypeJavelin.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJavelin.Affordance,
  AutoMovieArchetypeJavelin.Dimension
> {
  const { length, diameter, balance, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeJavelin.Dimension, number>
  >;
  const { kind } = dimensions.choices;
  const width: number = JAVELIN_CORD_WIDTH[kind];
  const cord: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { diameter: 1 } },
        { factor: 2 * JAVELIN_CORD },
      ],
    },
    { diameter },
  );
  const lower: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [{ factor: 1, powers: { balance: 1 } }, { factor: -width / 2 }],
    },
    { balance },
  );
  const upper: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [{ factor: 1, powers: { balance: 1 } }, { factor: width / 2 }],
    },
    { balance },
  );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  const wrapped: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { cord: 1 } }] },
    { cord },
  );
  return {
    id,
    name: `${kind}'s javelin`,
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#c9ccd1",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: balance } },
        },
      },
      {
        id: "tail",
        color: "#c9ccd1",
        shape: {
          type: "strut",
          radius,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        id: "cord",
        color: "#2c2f33",
        density: 0,
        shape: {
          type: "strut",
          radius: wrapped,
          from: { part: null, offset: { y: lower } },
          to: { part: null, offset: { y: upper } },
        },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "cord",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: cord,
        length: width,
      },
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: {
      mass,
      balance: {
        at: { part: null, offset: { y: balance } },
        against: ["tail"],
      },
      material: "composite",
      acoustic: "metal",
    },
  };
}
