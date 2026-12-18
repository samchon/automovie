import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import { THROWERS_ESTIMATES } from "../handheld-accessories/THROWERS_ESTIMATES";

/** A flat shaft along `+Y` with its handle at the butt and its spur near the end. */
export function declareStageAtlatl(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageAtlatl.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageAtlatl.Affordance,
  AutoMovieArchetypeStageAtlatl.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageAtlatl.Dimension, number>
  >;
  const { length, width, gripSetback, mass } = values;
  const { thickness } = THROWERS_ESTIMATES;
  // The hold's middle above the butt, and the spur below the top end.
  const hold: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { gripSetback: 1 } }] },
    values,
  );
  const spur: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { spurSetback: 1 } }] },
    values,
  );
  return {
    id,
    name: "atlatl",
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#8a6a45",
        shape: { type: "box", width, height: length, depth: thickness },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: hold },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: gripSetback,
      },
      {
        id: "spur",
        kind: "socket",
        direction: "along",
        at: {
          part: "shaft",
          align: { y: "max", z: "max" },
          offset: { y: spur },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
