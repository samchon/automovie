import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStartingBlock } from "../../sport/field/AutoMovieArchetypeStartingBlock";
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
  const { setback, spacing, angle, rail, plateWidth, plateHeight, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeStartingBlock.Dimension, number>
    >;
  const top: number = rail / 2;
  const thickness: number = STARTING_BLOCK_PLATE_THICKNESS;
  const plates = [
    { name: "front", x: -(rail + plateWidth) / 2, z: -setback },
    { name: "rear", x: (rail + plateWidth) / 2, z: -setback - spacing },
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
          depth: setback + spacing + plateHeight,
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
        ({ name, x, z }): IAutoMovieModelConnection => ({
          parent: {
            part: null,
            cast: {
              from: {
                part: null,
                offset: { x, y: top, z },
                turn: { x: -angle },
                reach: { z: -thickness },
              },
              toward: { x: 0, y: 1, z: 0 },
              stop: { plane: { part: null, offset: { y: top } } },
            },
            turn: { x: -angle },
          },
          child: { part: `${name}Plate`, align: { y: "min", z: "min" } },
        }),
      ),
    ],
    sites: plates.map(
      ({
        name,
      }): IAutoMovieModelSite<AutoMovieArchetypeStartingBlock.Affordance> => ({
        id: name,
        kind: "pedal",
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
