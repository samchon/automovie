import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { ICE_HOCKEY_STICK_BLADE } from "./ICE_HOCKEY_STICK_BLADE";

/** A thin blade reaching out from its heel, with a rectangular shaft on it. */
export function declareIceHockeyStick(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStick.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeIceHockeyStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const { length, head, reach, width, depth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeIceHockeyStick.Dimension, number>
    >;
  const shaft: number = AutoMovieCoreModelCompiler.derive(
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
    name: "ice hockey stick",
    dimensions,
    parts: [
      {
        id: "blade",
        color: "#1d1d1d",
        shape: {
          type: "box",
          width: reach,
          height: head,
          depth: ICE_HOCKEY_STICK_BLADE,
        },
      },
      {
        id: "shaft",
        color: "#d8d8d8",
        shape: { type: "box", width, height: shaft, depth },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "blade", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "blade", align: { x: "min", y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "shaft",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: depth,
        length: shaft,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: "blade",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: reach,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
