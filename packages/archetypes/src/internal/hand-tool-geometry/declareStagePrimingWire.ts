import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import { combine } from "../model-laws/combine";
import { PRIMING_WIRE } from "./PRIMING_WIRE";

/** A thin disc for the ring at the foot and the stem up to its point. */
export function declareStagePrimingWire(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStagePrimingWire.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStagePrimingWire.Affordance,
  AutoMovieArchetypeStagePrimingWire.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStagePrimingWire.Dimension, number>
  >;
  const { length, mass } = values;
  const { wire, ring } = PRIMING_WIRE;
  // The stem stands on the ring and ends at the wire's length.
  const stem: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { length: 1 } }, { factor: -ring }] },
    values,
  );
  return {
    id,
    name: "primingWire",
    dimensions,
    parts: [
      {
        id: "ring",
        color: "#4a4d52",
        surface: "steel",
        shape: {
          type: "strut",
          radius: combine([0.5, ring]),
          from: {
            part: null,
            offset: { x: combine([-0.5, wire]), y: combine([0.5, ring]) },
          },
          to: {
            part: null,
            offset: { x: combine([0.5, wire]), y: combine([0.5, ring]) },
          },
        },
      },
      {
        id: "stem",
        color: "#4a4d52",
        surface: "steel",
        shape: { type: "cylinder", radius: combine([0.5, wire]), height: stem },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "stem", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "ring",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: wire,
        length: ring,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "stem", align: { y: "max" } },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
