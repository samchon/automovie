import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDraw,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import type { IStageImplementRod } from "./IStageImplementRod";
import { touching } from "../contact-surfaces/touching";

/**
 * A field gun's implement: round rods stacked along `+Y` from its working end at
 * the origin, the last of them or a named one held in both hands. With `foot`,
 * something else works below the first rod, which stands at that height.
 */
export function declareStageFieldImplement(props: {
  id: string | undefined;
  name: string;
  location: IAutoMovieCompilerLocation;
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>;
  rods: readonly [IStageImplementRod, ...IStageImplementRod[]];
  held: IStageImplementRod;
  face: "normal" | "along";
  mass: { readonly dimension: "mass" };
  foot?: IAutoMovieModelDeclaration.IBind<number, LongImplementDrawDimension>;
  shares?: IAutoMovieModelDeclaration.INode<
    NonNullable<IAutoMovieModelPhysics["shares"]>,
    LongImplementDrawDimension
  >;
}): IAutoMovieModelDeclaration<"face" | "shaft", LongImplementDrawDimension> {
  const { rods, held } = props;
  return {
    type: "model",
    id: props.id ?? "longTool",
    location: props.location,
    name: props.name,
    draw: props.draw,
    parts: rods.map(({ radius, top, height, ...part }) => ({
      ...part,
      shape:
        top === undefined
          ? { type: "cylinder", radius, height }
          : {
              type: "tube",
              segments: 24,
              stations: [
                { y: 0, outer: radius },
                { y: height, outer: top },
              ],
            },
    })),
    connections: rods.map(({ id }, index) => ({
      parent:
        index === 0
          ? { part: null, offset: { y: props.foot ?? 0 } }
          : { part: rods[index - 1]!.id, align: { y: "max" } },
      child: { part: id, align: { y: "min" } },
    })),
    sites: touching([
      {
        id: "face",
        kind: "surface",
        direction: props.face,
        at: {
          ...(props.foot === undefined
            ? { part: rods[0].id, align: { y: "min" as const } }
            : { part: null }),
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: held.id,
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "two-hand",
        // Midway along the rod, a tapering one is as thick as the mean of its ends.
        aperture: { operator: "+", left: held.radius, right: held.top ?? held.radius },
        length: held.height,
      },
    ]),
    physics: {
      mass: props.mass,
      shares: props.shares,
      material: "composite",
      acoustic: "wood",
    },
  };
}
