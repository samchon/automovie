import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/**
 * A handheld vocal microphone lying along `+X`, its handle from the tail at the
 * origin to the grille, whose far end is the mouth's side.
 */
export function declareHandheldMicrophone(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeMicrophone.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeMicrophone.Dimension, number>
  >;
  const { tail, mass } = values;
  // The handle's run from the tail to where the grille begins.
  const neck: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { head: 1 } },
      ],
    },
    values,
  );
  // The axis lies the grille's radius above the floor.
  const axis: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { head: 1 } }] },
    values,
  );
  const handle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { tail: 1 } }] },
    values,
  );
  return {
    id,
    name: "microphone",
    dimensions,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: handle,
          from: { part: null, offset: { y: axis } },
          to: { part: "grille", align: { x: "min" } },
        },
        color: "#3a3d42",
      },
      {
        id: "grille",
        shape: { type: "sphere", radius: axis },
        color: "#b9bcc0",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: neck, y: axis } },
        child: { part: "grille", align: { x: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        grip: "power",
        aperture: tail,
        length: neck,
      },
      {
        id: "head",
        kind: "socket",
        direction: "along",
        at: {
          part: "grille",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: "z" },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
