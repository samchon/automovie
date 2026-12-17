import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import type { AutoMovieArchetypeStick } from "../../sport/equipment/AutoMovieArchetypeStick";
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
          height: width / 2,
          depth: width,
        },
      },
      {
        id: "toe",
        color,
        shape: {
          type: "box",
          width: width / 2,
          height: head / 2,
          depth: width,
        },
      },
      {
        id: "heel",
        color,
        shape: {
          type: "strut",
          radius: width / 2,
          from: { part: null, offset: { y: width / 2 } },
          to: { part: null, offset: { y: head } },
        },
      },
      {
        id: "shaft",
        color,
        shape: {
          type: "strut",
          radius: width / 2,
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
        length: length - head,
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
