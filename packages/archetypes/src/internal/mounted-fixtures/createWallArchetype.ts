import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { touching } from "../contact-surfaces/touching";
import { WALL_MASONRY_MODULE } from "./WALL_MASONRY_MODULE";
import { WALL_UNITS } from "./WALL_UNITS";
import { sitting } from "../contact-surfaces/sitting";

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
  const rectangle = (left: number, low: number, right: number, high: number) => [
    { x: left, y: low },
    { x: right, y: low },
    { x: right, y: high },
    { x: left, y: high },
  ];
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
                type: "pattern",
                // The first block stands in the lower left corner of the face.
                element: {
                  type: "extrusion",
                  depth: thickness,
                  outer: rectangle(
                    -length / 2,
                    -height / 2,
                    block.length - length / 2,
                    block.height - height / 2,
                  ),
                },
                rule: {
                  type: "lattice",
                  step: { x: block.length, y: 0, z: 0 },
                  row: { x: 0, y: block.height, z: 0 },
                  shifts: [0, -0.5],
                  fill: { outline: rectangle(-length / 2, -height / 2, length / 2, height / 2) },
                  // The wall is one part that states where it may break and into
                  // which blocks. `breach` and `fractureEnergy` decide when.
                  loose: [
                    rectangle(
                      breach.centre - breach.width / 2,
                      breach.bottom - height / 2,
                      breach.centre + breach.width / 2,
                      breach.bottom + breach.height - height / 2,
                    ),
                  ],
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
        at: { part: null, offset: { y: height, z: front } },
        length,
      },
      ...(low
        ? [
            sitting({
              id: "seat" as const,
              at: { part: null, offset: { y: height, z: front } },
              width: length,
              depth: thickness,
            }),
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
