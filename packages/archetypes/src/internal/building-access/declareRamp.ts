import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { RAMP_LANDING } from "./RAMP_LANDING";

/**
 * A thin slab whose upper face lies in the slope, a block under its upper half
 * and a landing level with the rise.
 *
 * The slab's thickness is picture only. It starts a millimetre above the point
 * where its lower face would meet the floor, so the toe it leaves out is lower
 * than the slab is thick. The block's front edge meets the slab's lower face at
 * the middle of the incline.
 */
export function declareRamp(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRamp.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRamp.Affordance,
  AutoMovieArchetypeRamp.Dimension
> {
  const { slope, rise, width, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRamp.Dimension, number>
  >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const run: number = law(
    [{ factor: 1, powers: { rise: 1, slope: -1 } }],
    { rise, slope },
  );
  const squares: number = law(
    [
      { factor: 1, powers: { run: 2 } },
      { factor: 1, powers: { rise: 2 } },
    ],
    { run, rise },
  );
  const length: number = law([{ factor: 1, powers: { squares: 0.5 } }], {
    squares,
  });
  const slab: number = 0.01;
  const color: string = "#b9b4a8";
  return {
    id,
    name: "ramp",
    dimensions,
    parts: [
      {
        id: "incline",
        color,
        shape: {
          type: "plate",
          width,
          thickness: slab,
          from: {
            part: null,
            facing: {
              out: {
                x: 0,
                y: run,
                z: law([{ factor: -1, powers: { rise: 1 } }], { rise }),
              },
            },
            reach: {
              z: law(
                [{ factor: slab, powers: { slope: -1 } }, { factor: 0.001 }],
                { slope },
              ),
            },
          },
          to: { part: "landing", align: { y: "max", z: "min" } },
          lies: "below",
        },
      },
      {
        id: "support",
        color,
        shape: {
          type: "box",
          width,
          height: law(
            [{ factor: 0.5, powers: { rise: 1 } }, { factor: -slab }],
            { rise },
          ),
          depth: law([{ factor: 0.5, powers: { run: 1 } }], { run }),
        },
      },
      {
        id: "landing",
        color,
        shape: { type: "box", width, height: rise, depth: RAMP_LANDING },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: run } },
        child: { part: "landing", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "landing", align: { y: "min", z: "min" } },
        child: { part: "support", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "slope",
        kind: "surface",
        at: {
          part: "incline",
          align: { y: "max", z: "max" },
          offset: {
            z: law([{ factor: -0.5, powers: { length: 1 } }], { length }),
          },
        },
        width,
        depth: length,
      },
      {
        id: "top",
        kind: "ledge",
        at: {
          part: "landing",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length: width,
      },
      {
        id: "landing",
        kind: "surface",
        at: { part: "landing", align: { y: "max" } },
        width,
        depth: RAMP_LANDING,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
