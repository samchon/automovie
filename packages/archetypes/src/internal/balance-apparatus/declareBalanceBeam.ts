import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBalanceBeam } from "../../gym/AutoMovieArchetypeBalanceBeam";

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
  const { length, height, width, sectionWidth, sectionDepth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeBalanceBeam.Dimension, number>
    >;
  const base: number = 0.08;
  const stands = [
    { name: "back", z: -0.28 * length },
    { name: "front", z: 0.28 * length },
  ] as const;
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
            { x: -width / 2, y: sectionDepth / 2 },
            { x: width / 2, y: sectionDepth / 2 },
            { x: sectionWidth / 2, y: 0 },
            { x: width / 2, y: -sectionDepth / 2 },
            { x: -width / 2, y: -sectionDepth / 2 },
            { x: -sectionWidth / 2, y: 0 },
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
            height: height - sectionDepth - base,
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
