import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import type { IStageImplementRod } from "./IStageImplementRod";

/**
 * A field gun's implement: round rods stacked along `+Y` from its working end at
 * the origin, the last of them or a named one held in both hands.
 */
export function declareStageFieldImplement<Dimension extends string>(props: {
  id: string | undefined;
  name: string;
  dimensions: IAutoMovieModelDimensions<Dimension, object>;
  rods: readonly [IStageImplementRod, ...IStageImplementRod[]];
  held: IStageImplementRod;
  face: "normal" | "along";
  mass: number;
  shares?: IAutoMovieModelPhysics["shares"];
}): IAutoMovieModelDeclaration<"face" | "shaft", Dimension> {
  const { rods, held } = props;
  return {
    id: props.id,
    name: props.name,
    dimensions: props.dimensions,
    parts: rods.map(({ radius, height, ...part }) => ({
      ...part,
      shape: { type: "cylinder", radius, height },
    })),
    connections: rods.map(({ id }, index) => ({
      parent:
        index === 0
          ? { part: null }
          : { part: rods[index - 1]!.id, align: { y: "max" } },
      child: { part: id, align: { y: "min" } },
    })),
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: props.face,
        at: {
          part: rods[0].id,
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: held.id,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "two-hand",
        aperture: AutoMovieCoreModelCompiler.derive(
          { terms: [{ factor: 2, powers: { radius: 1 } }] },
          { radius: held.radius },
        ),
        length: held.height,
      },
    ],
    physics: {
      mass: props.mass,
      shares: props.shares,
      material: "composite",
      acoustic: "wood",
    },
  };
}
