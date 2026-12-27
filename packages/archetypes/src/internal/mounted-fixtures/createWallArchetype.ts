import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { slabForm } from "../detail-forms/slabForm";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { WALL_FORMS } from "./WALL_FORMS";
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
  const form: AutoMovieArchetypeWall.IForm =
    params.form ?? WALL_FORMS[params.kind];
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
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeWall.Affordance, AutoMovieArchetypeWall.Dimension> = {
    type: "model",
    id: params.id ?? "wall",
    location: params.location,
    name: form.name,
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
    },
    parts: [
      {
        id: "wall",
        color: params.colors?.wall ?? FIXTURE_COLORS.wall.wall,
        roughness: 0.8,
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
      ...(form.seat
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
  if (params.detail !== "high") return model;
  // A formed concrete slab has a shallow reveal under the coping. Keep the
  // full thickness of the top where a hand or a seated figure bears on it.
  return Detail.apply(model, {
    detail: params.detail,
    drawings: [{
      part: "wall",
      // Every block of a coursed wall has its own chipped corners, for each may break away alone.
      form: breach === undefined
        ? slabForm("y", [
            [-1, -0.96], [-0.994, -1], [0.994, -1], [1, -0.96],
            [1, 0.96], [0.994, 1], [-0.994, 1], [-1, 0.96],
          ], [
            [0, 1, 1], [0.89, 1, 1], [0.898, 0.96, 0.996],
            [0.917, 0.96, 0.996], [0.925, 1, 1], [1, 1, 1],
          ])
        : { type: "truncate", share: CHIP },
    }],
  });
}

/** What a chipped corner takes from each end of a masonry block's edges, by the edge. A design choice. */
const CHIP = 0.06;
