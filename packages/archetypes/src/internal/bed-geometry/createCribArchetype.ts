import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeCrib } from "../../furniture/AutoMovieArchetypeCrib";
import { BED_CORNERS } from "./BED_CORNERS";
import { drawBed } from "./drawBed";

const FRAME: string = "#c9cdd2";

/**
 * A slat's diameter, a rail's diameter, a corner post's side and the support
 * panel's thickness, estimates, metres.
 */
const SLAT: number = 0.02;
const BAR: number = 0.03;
const POST: number = 0.05;
const DECK: number = 0.02;

/**
 * The widest clear gap between slats, metres: 16 CFR 1508.4(a), 2 3/8 in (6
 * cm).
 */
const GAP: number = 0.06;

/** Each side's tag, rail, sign and the edges of the support and frame that meet. */
const SIDES = [
  ["a", "left", 1, "max", "min"],
  ["b", "right", -1, "min", "max"],
] as const;

/**
 * A full-size crib: a mattress on a support panel inside four slatted frames
 * between the corner posts. The support lies at its lowest setting.
 */
export function createCribArchetype(
  params: AutoMovieArchetypeCrib.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCrib.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBed("crib", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareCrib(dimensions.value, params.id));
}

function declareCrib(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBed.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrib.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const { width, length, height, rail, thickness, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeBed.Dimension, number>
    >;
  const support: number = height - rail;
  const x: number = width / 2 + BAR / 2;
  const z: number = length / 2 + BAR / 2;
  const top: number = height - BAR / 2;
  return {
    id,
    name: "crib bed",
    dimensions,
    parts: [
      {
        id: "support",
        shape: { type: "box", width, height: DECK, depth: length },
        color: FRAME,
      },
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        density: 0.3,
      },
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelElement => ({
          id: `post-${k}`,
          shape: { type: "box", width: POST, height, depth: POST },
          color: FRAME,
        }),
      ),
      ...SIDES.flatMap(([tag, side, sign]): IAutoMovieModelElement[] => [
        declareBar(
          `rail-${side}`,
          { x: sign * x, y: top, z: -length / 2 },
          { x: sign * x, y: top, z: length / 2 },
        ),
        {
          id: `base-side-${tag}`,
          shape: { type: "box", width: BAR, height: DECK, depth: length },
          color: FRAME,
        },
        {
          id: `base-end-${tag}`,
          shape: { type: "box", width, height: DECK, depth: BAR },
          color: FRAME,
        },
        declareBar(
          `rail-end-${tag}`,
          { x: -width / 2, y: top, z: sign * z },
          { x: width / 2, y: top, z: sign * z },
        ),
        declareSlat(`slat-side-${tag}`, height - BAR - support),
        declareSlat(`slat-end-${tag}`, height - BAR - support),
      ]),
    ],
    repeats: SIDES.flatMap(
      ([tag]): IAutoMovieModelRepeat[] => [
        declareSlatRow(`slat-side-${tag}`, `base-side-${tag}`, "z", length),
        declareSlatRow(`slat-end-${tag}`, `base-end-${tag}`, "x", width),
      ],
    ),
    connections: [
      {
        parent: { part: null, offset: { y: support } },
        child: { part: "support", align: { y: "max" } },
      },
      {
        parent: { part: "support", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      ...BED_CORNERS.map(
        ([k, sx, , sz]): IAutoMovieModelConnection => ({
          parent: {
            part: null,
            offset: { x: (sx * width) / 2, z: (sz * length) / 2 },
          },
          child: {
            part: `post-${k}`,
            align: {
              x: sx > 0 ? "min" : "max",
              y: "min",
              z: sz > 0 ? "min" : "max",
            },
          },
        }),
      ),
      // The flat lower rails share the support's faces and meet its four edges.
      ...SIDES.flatMap(
        ([tag, , , edge, inner]): IAutoMovieModelConnection[] => [
          {
            parent: { part: "support", align: { x: edge } },
            child: { part: `base-side-${tag}`, align: { x: inner } },
          },
          {
            parent: { part: "support", align: { z: edge } },
            child: { part: `base-end-${tag}`, align: { z: inner } },
          },
        ],
      ),
    ],
    sites: [
      ...SIDES.map(
        ([
          ,
          side,
          sign,
        ]): IAutoMovieModelSite<AutoMovieArchetypeCrib.Affordance> => ({
          id: `${side}Rail`,
          kind: "bar",
          symmetry: "round",
          at: {
            part: `rail-${side}`,
            axes: "model",
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          grip: "power",
          length,
        }),
      ),
      {
        id: "surface",
        kind: "surface",
        at: { part: "mattress", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}

/** A top rail between two points of the model's frame. */
function declareBar(
  id: string,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
): IAutoMovieModelElement {
  return {
    id,
    shape: {
      type: "strut",
      radius: BAR / 2,
      from: { part: null, offset: from },
      to: { part: null, offset: to },
    },
    color: FRAME,
  };
}

/** An upright slat on its copy's frame, as high as the top rail's underside. */
function declareSlat(id: string, rise: number): IAutoMovieModelElement {
  return {
    id,
    shape: {
      type: "strut",
      radius: SLAT / 2,
      from: { part: null },
      to: { part: null, offset: { y: rise } },
    },
    color: FRAME,
  };
}

/**
 * The slats along one lower rail, spaced evenly over its `span` with half a step
 * at each end. Their count is the fewest whose clear gaps stay within the limit.
 */
function declareSlatRow(
  id: string,
  base: string,
  along: "x" | "z",
  span: number,
): IAutoMovieModelRepeat {
  return {
    parts: [id],
    at: { part: base, align: { y: "max" } },
    course: { type: "line", along, align: "center", length: span, space: "around" },
    count: Math.ceil(span / (GAP + SLAT)),
    first: 1,
  };
}
