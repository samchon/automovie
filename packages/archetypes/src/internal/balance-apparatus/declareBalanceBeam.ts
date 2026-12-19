import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";

/**
 * A beam along Z, widest at the middle of its depth, on two floor stands.
 *
 * The stands are simplified: each foot stays inside the norm's greatest base
 * width.
 */
export function declareBalanceBeam(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBalanceBeam.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalanceBeam.Affordance,
  AutoMovieArchetypeBalanceBeam.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBalanceBeam.Dimension, number>
  >;
  const { length, height, width, mass } = values;
  const base: number = 0.08;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeBalanceBeam.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // Each stand's middle lies 0.28 of the beam's length from the beam's middle.
  const along: number = sum({ factor: 0.28, powers: { length: 1 } });
  // A stand fills the gap between its foot and the beam's underside.
  const tall: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: -1, powers: { sectionDepth: 1 } },
    { factor: -base },
  );
  const stands = [
    { name: "back", z: sum({ factor: -0.28, powers: { length: 1 } }) },
    { name: "front", z: along },
  ] as const;
  /** Half of one of the beam's section figures, to either side of its axis. */
  const half = (
    name: "width" | "sectionWidth" | "sectionDepth",
    factor: 0.5 | -0.5,
  ): number => sum({ factor, powers: { [name]: 1 } });
  return {
    id,
    name: "balance beam",
    dimensions,
    parts: [
      {
        id: "beam",
        color: "#ccaa79",
        shape: {
          type: "extrusion",
          outer: [
            { x: half("width", -0.5), y: half("sectionDepth", 0.5) },
            { x: half("width", 0.5), y: half("sectionDepth", 0.5) },
            { x: half("sectionWidth", 0.5), y: 0 },
            { x: half("width", 0.5), y: half("sectionDepth", -0.5) },
            { x: half("width", -0.5), y: half("sectionDepth", -0.5) },
            { x: half("sectionWidth", -0.5), y: 0 },
          ],
          depth: length,
        },
      },
      ...stands.flatMap(({ name }): IAutoMovieModelElement[] => [
        {
          id: `foot-${name}`,
          color: "#484e5b",
          shape: { type: "box", width: 1.06, height: base, depth: 0.2 },
        },
        {
          id: `stand-${name}`,
          color: "#636d82",
          shape: {
            type: "box",
            width: 0.12,
            height: tall,
            depth: 0.14,
          },
        },
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "beam", align: { y: "max" } },
      },
      ...stands.flatMap(({ name, z }) => [
        {
          parent: {
            part: "beam",
            align: { y: "min" as const },
            offset: { z },
          },
          child: { part: `stand-${name}`, align: { y: "max" as const } },
        },
        {
          parent: { part: `stand-${name}`, align: { y: "min" as const } },
          child: { part: `foot-${name}`, align: { y: "max" as const } },
        },
      ]),
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "beam", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
