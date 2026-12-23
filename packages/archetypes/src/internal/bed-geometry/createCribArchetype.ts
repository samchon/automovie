import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeCrib } from "../../models/furniture/AutoMovieArchetypeCrib";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { BED_CORNERS } from "./BED_CORNERS";
import { drawBed } from "./drawBed";

type Value = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeBed.Dimension>;

const FRAME: string = "#c9cdd2";

/**
 * Authored diameters of a slat and a rail, side of a corner post and thickness
 * of the support panel, metres.
 */
const SLAT: number = 0.02;
const BAR: number = 0.03;
const POST: number = 0.05;
const DECK: number = 0.02;

/** The middle of a lift grip in from the end of a lower rail, metres: authored. */
const CORNER: number = 0.1;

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
  params: AutoMovieArchetypeCrib.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrib.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const rail = { dimension: "rail" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  const support = { operator: "-", left: height, right: rail } as const;
  const east = { operator: "/", left: width, right: 2 } as const;
  const west = { operator: "*", left: width, right: -0.5 } as const;
  const near = { operator: "*", left: length, right: -0.5 } as const;
  const far = { operator: "/", left: length, right: 2 } as const;
  const x = { operator: "+", left: east, right: BAR / 2 } as const;
  const z = { operator: "+", left: far, right: BAR / 2 } as const;
  const top = { operator: "-", left: height, right: BAR / 2 } as const;
  const slat = { operator: "-", left: rail, right: BAR } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "crib bed",
    draw: drawBed("crib", params, seed),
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
        // Authored, against the other parts: a mattress is mostly foam.
        density: 0.3,
      },
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> => ({
          id: `post-${k}`,
          shape: { type: "box", width: POST, height, depth: POST },
          color: FRAME,
        }),
      ),
      ...SIDES.flatMap(([tag, side, sign]): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension>[] => [
        declareBar(
          `rail-${side}`,
          {
            x: { operator: "*", left: sign, right: x },
            y: top,
            z: near,
          },
          {
            x: { operator: "*", left: sign, right: x },
            y: top,
            z: far,
          },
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
          {
            x: west,
            y: top,
            z: { operator: "*", left: sign, right: z },
          },
          {
            x: east,
            y: top,
            z: { operator: "*", left: sign, right: z },
          },
        ),
        declareSlat(`slat-side-${tag}`, slat),
        declareSlat(`slat-end-${tag}`, slat),
      ]),
    ],
    repeats: SIDES.flatMap(
      ([tag]): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, AutoMovieArchetypeBed.Dimension>[] => [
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
        ([k, sx, , sz]): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension> => ({
          parent: {
            part: null,
            offset: {
              x: { operator: "*", left: 0.5 * sx, right: width },
              z: { operator: "*", left: 0.5 * sz, right: length },
            },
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
        ([tag, , , edge, inner]): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension>[] => [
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
        ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeCrib.Affordance>, AutoMovieArchetypeBed.Dimension> => ({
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
      ...declareLiftSites<AutoMovieArchetypeBed.Dimension>({
        parts: {
          frontLeftLift: "base-side-a",
          frontRightLift: "base-side-b",
          rearLeftLift: "base-side-a",
          rearRightLift: "base-side-b",
        },
        along: "z",
        x: BAR / 2,
        z: CORNER,
        aperture: DECK,
      }),
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}

/** A top rail between two points of the model's frame. */
function declareBar(
  id: string,
  from: { x: Value; y: Value; z: Value },
  to: { x: Value; y: Value; z: Value },
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> {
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
function declareSlat(id: string, rise: Value): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> {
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
  span: Value,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, AutoMovieArchetypeBed.Dimension> {
  return {
    parts: [id],
    at: { part: base, align: { y: "max" } },
    course: {
      type: "line",
      along,
      align: "center",
      length: span,
      space: "around",
    },
    spacing: {
      most: GAP + SLAT,
    },
    first: 1,
  };
}
