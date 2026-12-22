import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { RAMP_LANDING } from "./RAMP_LANDING";

/**
 * A thin slab whose upper face lies in the slope, a block under its upper half
 * and a landing level with the rise.
 *
 * The slab's thickness is picture only. Its lower face starts on the floor, so
 * the toe it leaves out is lower than the slab is thick. The block's front edge
 * meets the slab's lower face at the middle of the incline.
 */
export function declareRamp(
  params: AutoMovieArchetypeRamp.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRamp.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRamp.Affordance,
  AutoMovieArchetypeRamp.Dimension
> {
  const { id = "ramp", location } = params;
  const rise = { dimension: "rise" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const run = { dimension: "run" } as const;
  const length = { dimension: "length" } as const;
  const slab: number = 0.01;
  const color: string = "#b9b4a8";
  const down = {
    y: { operator: "*", left: -1, right: rise },
    z: { operator: "*", left: -1, right: run },
  } as const;
  /** Out of the slope's face. */
  const face = { out: { x: 0, y: run, z: down.y } } as const;
  const crest = { part: "landing", align: { y: "max", z: "min" } } as const;
  return {
    type: "model",
    id,
    location,
    name: "ramp",
    draw,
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
            cast: {
              from: { ...crest, facing: face, reach: { y: -slab } },
              toward: { x: 0, ...down },
              stop: { plane: { part: null } },
            },
            facing: face,
            reach: { y: slab },
          },
          to: crest,
          lies: "below",
        },
      },
      {
        id: "support",
        color,
        shape: {
          type: "strut",
          section: { width, depth: { operator: "*", left: 0.5, right: run } },
          from: {
            part: null,
            offset: { z: { operator: "*", left: 0.75, right: run } },
          },
          to: {
            part: "incline",
            cast: {
              from: {
                part: null,
                offset: { z: { operator: "*", left: 0.5, right: run } },
              },
              toward: { x: 0, y: 1, z: 0 },
            },
            axes: "model",
            offset: { z: { operator: "*", left: 0.25, right: run } },
          },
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
    ],
    sites: [
      {
        id: "slope",
        kind: "surface",
        at: {
          part: "incline",
          align: { y: "max", z: "max" },
          offset: {
            z: { operator: "*", left: -0.5, right: length },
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
