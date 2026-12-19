import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { FIELD_HOCKEY_STICK_TOE } from "./FIELD_HOCKEY_STICK_TOE";

/** A round shaft on a round heel, with a flat head and its upturned toe. */
export function declareFieldHockeyStick(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStick.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const { length, head, width, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeFieldHockeyStick.Dimension, number>
  >;
  const color: string = "#2b5797";
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { width: 1 } }] },
    { width },
  );
  const rise: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { head: 1 } }] },
    { head },
  );
  const handle: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { head: 1 } },
      ],
    },
    { length, head },
  );
  return {
    id,
    name: "field hockey stick",
    dimensions,
    parts: [
      {
        id: "head",
        color,
        shape: {
          type: "box",
          width: FIELD_HOCKEY_STICK_TOE,
          height: half,
          depth: width,
        },
      },
      {
        id: "toe",
        color,
        shape: {
          type: "box",
          width: half,
          height: rise,
          depth: width,
        },
      },
      {
        id: "heel",
        color,
        shape: {
          type: "strut",
          radius: half,
          // Up from the head's top on the shaft's line.
          from: { part: "head", align: { x: { share: 0.25 }, y: "max" } },
          to: { part: null, offset: { y: head } },
        },
      },
      {
        id: "shaft",
        color,
        shape: {
          type: "strut",
          radius: half,
          from: { part: "heel", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [
      {
        // A quarter of the head lies behind the shaft's line.
        parent: { part: null, offset: { x: -FIELD_HOCKEY_STICK_TOE / 4 } },
        child: { part: "head", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "head", align: { x: "max", y: "min" } },
        child: { part: "toe", align: { x: "max", y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: width,
        length: handle,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: FIELD_HOCKEY_STICK_TOE,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
