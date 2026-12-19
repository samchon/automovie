import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { CRICKET_BAT_HANDLE } from "./CRICKET_BAT_HANDLE";

/** A flat blade standing on its toe with a round handle on its shoulder. */
export function declareCricketBat(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStick.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketBat.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  const { length, head, width, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCricketBat.Dimension, number>
  >;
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
    name: "cricket bat",
    dimensions,
    parts: [
      {
        id: "blade",
        color: "#e8d3a1",
        shape: { type: "box", width, height: head, depth },
      },
      {
        id: "handle",
        color: "#1d1d1d",
        shape: {
          type: "strut",
          radius: CRICKET_BAT_HANDLE / 2,
          from: { part: "blade", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "blade", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        length: handle,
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
        width,
        depth: head,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
