import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { VAULTING_POLE_BREAK } from "./VAULTING_POLE_BREAK";
import { VAULTING_POLE_HAND } from "./VAULTING_POLE_HAND";
import { VAULTING_POLE_STAGES } from "./VAULTING_POLE_STAGES";
import { VAULTING_POLE_TOLERANCE } from "./VAULTING_POLE_TOLERANCE";

/**
 * One round pole standing on its plant end, which bends between that end and the
 * upper hand.
 */
export function declareVaultingPole(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeVaultingPole.Dimension,
    { series: AutoMovieArchetypeVaultingPole.Series }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingPole.Affordance,
  AutoMovieArchetypeVaultingPole.Dimension
> {
  const { length, diameter, hold, spacing, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeVaultingPole.Dimension, number>
    >;
  const top: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { hold: 1 } },
      ],
    },
    { length, hold },
  );
  const upper: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { hold: 1 } },
        { factor: -VAULTING_POLE_HAND / 2 },
      ],
    },
    { length, hold },
  );
  const lower: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { hold: 1 } },
        { factor: -1, powers: { spacing: 1 } },
        { factor: -VAULTING_POLE_HAND / 2 },
      ],
    },
    { length, hold, spacing },
  );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  const grips = [
    { name: "topGrip", y: upper },
    { name: "lowerGrip", y: lower },
  ] as const;
  const taken = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    id,
    name: `vaulting pole, ${dimensions.choices.series} series`,
    dimensions,
    parts: [
      {
        id: "link",
        color: "#d8c23a",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    // The pole above the upper hand stays with the link below it.
    bends: [
      {
        id: "bend",
        part: "link",
        length: top,
        about: { x: 1, y: 0, z: 0 },
        shortest: VAULTING_POLE_BREAK,
        longest: VAULTING_POLE_TOLERANCE,
        halvings: VAULTING_POLE_STAGES,
      },
    ],
    sites: [
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        materialPart: "link-0",
        at: {
          part: "link",
          align: { y: "min" },
          facing: {
            out: { x: 0, y: -1, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
          axes: "model",
        },
      },
      ...grips.map(
        ({
          name,
          y,
        }): IAutoMovieModelSite<AutoMovieArchetypeVaultingPole.Affordance> => ({
          id: name,
          kind: "handle",
          symmetry: "round",
          materialPart: "link",
          at: {
            part: "link",
            align: { y: "min" },
            offset: { y },
            facing: taken,
            axes: "model",
          },
          grip: "power",
          aperture: diameter,
          length: VAULTING_POLE_HAND,
        }),
      ),
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: { part: "link", facing: taken, axes: "model" },
        grip: "two-hand",
        aperture: diameter,
        length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
