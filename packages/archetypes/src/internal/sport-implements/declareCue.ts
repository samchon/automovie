import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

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
  const y: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { butt: 1 } }] },
    { butt },
  );
  const start: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { length: 1 } }] },
    { length },
  );
  const quarter: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.25, powers: { length: 1 } }] },
    { length },
  );
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { length: 1 } }] },
    { length },
  );
  const back: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 3 / 8, powers: { butt: 1 } },
        { factor: 1 / 8, powers: { tip: 1 } },
      ],
    },
    { butt, tip },
  );
  const front: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1 / 8, powers: { butt: 1 } },
        { factor: 3 / 8, powers: { tip: 1 } },
      ],
    },
    { butt, tip },
  );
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
          radius: y,
          from: { part: null, offset: { x: start, y } },
          to: { part: null, offset: { y } },
        },
      },
      {
        // Each half of the shaft takes the taper's radius at its middle.
        id: "shaft-back",
        color: "#e8d8b8",
        shape: {
          type: "strut",
          radius: back,
          from: { part: null, offset: { y } },
          to: { part: null, offset: { x: quarter, y } },
        },
      },
      {
        id: "shaft-front",
        color: "#e8d8b8",
        shape: {
          type: "strut",
          radius: front,
          from: { part: null, offset: { x: quarter, y } },
          to: { part: null, offset: { x: half, y } },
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
        length: half,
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
        length: half,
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
