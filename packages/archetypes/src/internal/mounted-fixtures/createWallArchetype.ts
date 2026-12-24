import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { touching } from "../contact-surfaces/touching";
import { WALL_MASONRY_MODULE } from "./WALL_MASONRY_MODULE";
import { WALL_UNITS } from "./WALL_UNITS";

/**
 * A slab of wall on the floor. One with a breach is laid in half-bond masonry,
 * and each block whose centre lies in the breach breaks off by itself.
 */
export function createWallArchetype(
  params: AutoMovieArchetypeWall.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWall.Affordance,
  AutoMovieArchetypeWall.Dimension
> {
  const { height, length, thickness, breach, fractureEnergy } = params;
  const block = breach?.block ?? WALL_MASONRY_MODULE;
  const low = params.kind === "low";
  const size = { width: length, height, depth: thickness };
  const front = thickness / 2;
  const measure = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measure the finished wall in metres.",
  } as const;
  return {
    type: "model", id: params.id ?? "wall", location: params.location,
    name: low ? "low wall" : "wall",
    draw: {
      family: "wall", units: WALL_UNITS, seed,
      fixed: { height, length, thickness, mass: params.mass, fractureEnergy },
      limits: {
        height: measure, length: measure, thickness: measure,
        mass: { ...measure, unit: "kg", source: "Weigh the intact wall." },
        fractureEnergy: {
          ...measure, unit: "J", required: breach === undefined ? undefined : true,
          source: "Calibrated impact threshold for the selected breach.",
        },
      },
      choices: { kind: { value: params.kind, options: { full: {}, low: {} } } },
    },
    parts: [
      {
        id: "wall",
        color: "#d8d2c4",
        shape:
          breach === undefined
            ? { type: "box", ...size }
            : {
                type: "masonry",
                ...size,
                block: { width: block.length, height: block.height },
                // @todo Waits for joints between a part's repeated copies that
                // break at a stated strength. Then the wall declares its blocks,
                // its bond and its mortar, a blow decides which blocks fall, and
                // those joints replace `breach`, `fractureEnergy` and this
                // rectangle.
                loose: {
                  x: breach.centre,
                  bottom: breach.bottom,
                  width: breach.width,
                  height: breach.height,
                },
              },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "wall", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "face",
        kind: "surface",
        at: {
          part: null,
          offset: { y: height / 2, z: front },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: length,
        depth: height,
      },
      {
        id: "top",
        kind: "ledge",
        at: { part: null, offset: { y: height, z: front } },
        length,
      },
      ...(low
        ? [
            {
              id: "seat" as const,
              kind: "seat" as const,
              at: { part: null, offset: { y: height, z: front } },
              width: length,
              depth: thickness,
            },
          ]
        : []),
    ]),
    ...(breach === undefined
      ? {}
      : { fragments: [{ id: "block", parts: ["wall"], each: "loose" }] }),
    physics: {
      mass: { dimension: "mass" },
      material: "concrete",
      ...(fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: { dimension: "fractureEnergy" } as const } }),
    },
  };
}
