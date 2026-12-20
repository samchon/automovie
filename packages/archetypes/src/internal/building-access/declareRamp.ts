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
 * The slab's thickness is picture only. It starts a millimetre above the point
 * where its lower face would meet the floor, so the toe it leaves out is lower
 * than the slab is thick. The block's front edge meets the slab's lower face at
 * the middle of the incline.
 */
export function declareRamp(
  params: AutoMovieArchetypeRamp.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRamp.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRamp.Affordance,
  AutoMovieArchetypeRamp.Dimension
> {
  const { id = "ramp", location } = params;
  const slope = { dimension: "slope" } as const;
  const rise = { dimension: "rise" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const run = { dimension: "run" } as const;
  const length = { dimension: "length" } as const;
  const slab: number = 0.01;
  const color: string = "#b9b4a8";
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
            facing: {
              out: {
                x: 0,
                y: run,
                z: { operator: "*", left: -1, right: rise },
              },
            },
            reach: {
              z: {
                operator: "+",
                left: { operator: "/", left: slab, right: slope },
                right: 0.001,
              },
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
          height: {
            operator: "-",
            left: { operator: "*", left: 0.5, right: rise },
            right: slab,
          },
          depth: { operator: "*", left: 0.5, right: run },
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
