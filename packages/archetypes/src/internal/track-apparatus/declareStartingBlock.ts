import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";
import { STARTING_BLOCK_PLATE_THICKNESS } from "./STARTING_BLOCK_PLATE_THICKNESS";

/**
 * A rail back from the origin and, one on each side of it, two plates that lean
 * back by the set angle with their faces forward and up.
 */
export function declareStartingBlock(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStartingBlock.Dimension,
    { model: AutoMovieArchetypeStartingBlock.Model }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStartingBlock.Affordance,
  AutoMovieArchetypeStartingBlock.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStartingBlock.Dimension, number>
  >;
  const { rail, plateWidth, plateHeight, mass } = values;
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeStartingBlock.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const top: number = sum({ factor: 0.5, powers: { rail: 1 } });
  const thickness: number = STARTING_BLOCK_PLATE_THICKNESS;
  // The rear plate lies the drawn spacing behind the front one.
  const behind: number = sum(
    { factor: -1, powers: { setback: 1 } },
    { factor: -1, powers: { spacing: 1 } },
  );
  const length: number = sum(
    { factor: 1, powers: { setback: 1 } },
    { factor: 1, powers: { spacing: 1 } },
    { factor: 1, powers: { plateHeight: 1 } },
  );
  const front: number = sum({ factor: -1, powers: { setback: 1 } });
  // The plates lean back, against the sense of a turn about +X.
  const lean: number = sum({ factor: -1, powers: { angle: 1 } });
  const plates = [
    { name: "front", side: "min", inner: "max", z: front },
    { name: "rear", side: "max", inner: "min", z: behind },
  ] as const;
  return {
    id,
    name: `starting block ${dimensions.choices.model}`,
    dimensions,
    parts: [
      {
        id: "rail",
        color: "#8a8d91",
        shape: {
          type: "box",
          width: rail,
          height: top,
          depth: length,
        },
      },
      ...plates.map(
        ({ name }): IAutoMovieModelElement => ({
          id: `${name}Plate`,
          color: "#2c2f33",
          shape: {
            type: "box",
            width: plateWidth,
            height: plateHeight,
            depth: thickness,
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "rail", align: { y: "min", z: "max" } },
      },
      // The plate's back edge lies at the rail's top and its face's foot the
      // setting behind the rail's front end.
      ...plates.map(
        ({ name, side, inner, z }): IAutoMovieModelConnection => ({
          // Each plate stands against the rail's side.
          parent: {
            part: null,
            cast: {
              from: {
                part: "rail",
                align: { x: side, y: "max", z: "max" },
                offset: { z },
                turn: { x: lean },
                reach: { z: -thickness },
              },
              toward: { x: 0, y: 1, z: 0 },
              stop: { plane: { part: null, offset: { y: top } } },
            },
            turn: { x: lean },
          },
          child: {
            part: `${name}Plate`,
            align: { x: inner, y: "min", z: "min" },
          },
        }),
      ),
    ],
    sites: plates.map(
      ({
        name,
      }): IAutoMovieModelSite<AutoMovieArchetypeStartingBlock.Affordance> => ({
        id: name,
        kind: "surface",
        at: {
          part: `${name}Plate`,
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: plateWidth,
        depth: plateHeight,
      }),
    ),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
