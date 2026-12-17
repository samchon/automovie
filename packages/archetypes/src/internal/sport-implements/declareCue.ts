import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../sport/equipment/AutoMovieArchetypeCue";

/** A butt and a shaft in two narrowing steps, lying on the floor along X. */
export function declareCue(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCue.Dimension,
    { buttSize: AutoMovieArchetypeCue.Butt; shaft: AutoMovieArchetypeCue.Shaft }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCue.Affordance,
  AutoMovieArchetypeCue.Dimension
> {
  const { length, butt, tip, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCue.Dimension, number>
  >;
  const { buttSize, shaft } = dimensions.choices;
  const y: number = butt / 2;
  const along = { x: 1, y: 0, z: 0 };
  return {
    id,
    name: `pool cue, ${buttSize} butt, ${shaft} shaft`,
    dimensions,
    parts: [
      {
        id: "butt",
        color: "#3b2414",
        shape: {
          type: "strut",
          radius: butt / 2,
          from: { part: null, offset: { x: -length / 2, y } },
          to: { part: null, offset: { y } },
        },
      },
      {
        // Each half of the shaft takes the taper's radius at its middle.
        id: "shaft-back",
        color: "#e8d8b8",
        shape: {
          type: "strut",
          radius: (3 * butt + tip) / 8,
          from: { part: null, offset: { y } },
          to: { part: null, offset: { x: length / 4, y } },
        },
      },
      {
        id: "shaft-front",
        color: "#e8d8b8",
        shape: {
          type: "strut",
          radius: (butt + 3 * tip) / 8,
          from: { part: null, offset: { x: length / 4, y } },
          to: { part: null, offset: { x: length / 2, y } },
        },
      },
    ],
    sites: [
      {
        id: "butt",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "butt",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        grip: "power",
        aperture: butt,
        length: length / 2,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft-back",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        grip: "precision",
        length: length / 2,
      },
      {
        id: "tip",
        kind: "socket",
        direction: "along",
        at: {
          part: "shaft-front",
          align: { y: "max" },
          axes: "model",
          facing: { out: along, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
