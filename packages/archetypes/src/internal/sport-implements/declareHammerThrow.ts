import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { HAMMER_THROW_HANDLE } from "./HAMMER_THROW_HANDLE";
import { HAMMER_THROW_HANDLE_WIDTH } from "./HAMMER_THROW_HANDLE_WIDTH";
import { HAMMER_THROW_WIRE } from "./HAMMER_THROW_WIRE";

/**
 * A metal head on the floor with its wire upright and a two-hand handle across
 * the wire's end. The length runs from the handle's inside to the head's far
 * end.
 */
export function declareHammerThrow(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeHammerThrow.Dimension,
    { kind: AutoMovieArchetypeHammerThrow.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammerThrow.Affordance,
  AutoMovieArchetypeHammerThrow.Dimension
> {
  const { length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHammerThrow.Dimension, number>
  >;
  const x: number = HAMMER_THROW_HANDLE_WIDTH / 2;
  // The handle lies across the wire's end, its inside on the end.
  const across = (side: number): IAutoMovieModelAnchor => ({
    part: "wire",
    align: { y: "max" },
    axes: "model",
    offset: { x: side * x, y: HAMMER_THROW_HANDLE / 2 },
  });
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: `${dimensions.choices.kind}'s hammer`,
    dimensions,
    parts: [
      {
        id: "head",
        color: "#4a4d52",
        shape: { type: "sphere", radius },
      },
      {
        id: "wire",
        color: "#8a8d91",
        shape: {
          type: "strut",
          radius: HAMMER_THROW_WIRE / 2,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
      {
        id: "handle",
        color: "#2c2f33",
        shape: {
          type: "strut",
          radius: HAMMER_THROW_HANDLE / 2,
          from: across(-1),
          to: across(1),
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "head", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "two-hand",
        aperture: HAMMER_THROW_HANDLE,
        length: HAMMER_THROW_HANDLE_WIDTH,
      },
      {
        id: "head",
        kind: "surface",
        direction: "along",
        at: { part: "head", facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
