import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrib } from "../../models/furniture/AutoMovieArchetypeCrib";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { BED_BUILD } from "./BED_BUILD";
import { BED_COLORS } from "./BED_COLORS";
import { BED_CORNERS } from "./BED_CORNERS";
import { BED_DRESS } from "./BED_DRESS";
import type { IBedInputs } from "./IBedInputs";
import { drawBed } from "./drawBed";

type Value = IAutoMovieModelDeclaration.IBind<number, IBedInputs.Dimension>;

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
  { detail, ...params }: AutoMovieArchetypeCrib.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrib.Affordance,
  IBedInputs.Dimension
> {
  const build: IBedInputs.ICribBuild = {
    ...BED_BUILD.crib,
    ...params.build,
  };
  const colors = { ...BED_COLORS.crib, ...params.colors };
  const { bar: BAR, post: POST, deck: DECK } = build;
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
  const barRadius = scaled<never>(0.5, BAR);
  const x = { operator: "+", left: east, right: barRadius } as const;
  const z = { operator: "+", left: far, right: barRadius } as const;
  const top = { operator: "-", left: height, right: barRadius } as const;
  const slat = { operator: "-", left: rail, right: BAR } as const;
  const pitch: Value = sum<never>(build.slatGap, build.slat);
  return dressModel<AutoMovieArchetypeCrib.Affordance, IBedInputs.Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "crib bed",
    draw: drawBed("crib", params, seed),
    parts: [
      {
        id: "support",
        shape: { type: "box", width, height: DECK, depth: length },
        color: colors.frame,
      },
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: colors.mattress,
        density: build.mattressDensity,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      ...BED_CORNERS.map(
        (
          [k],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension> => ({
          id: `post-${k}`,
          shape: { type: "box", width: POST, height, depth: POST },
          color: colors.frame,
        }),
      ),
      ...SIDES.flatMap((
        [tag, side, sign],
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension>[] => [
        declareBar(
          BAR,
          colors.frame,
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
          color: colors.frame,
        },
        {
          id: `base-end-${tag}`,
          shape: { type: "box", width, height: DECK, depth: BAR },
          color: colors.frame,
        },
        declareBar(
          BAR,
          colors.frame,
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
        declareSlat(build.slat, colors.frame, `slat-side-${tag}`, slat),
        declareSlat(build.slat, colors.frame, `slat-end-${tag}`, slat),
      ]),
    ],
    repeats: SIDES.flatMap(
      (
        [tag],
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, IBedInputs.Dimension>[] => [
        declareSlatRow(pitch, `slat-side-${tag}`, `base-side-${tag}`, "z", length),
        declareSlatRow(pitch, `slat-end-${tag}`, `base-end-${tag}`, "x", width),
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
        (
          [k, sx, , sz],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, IBedInputs.Dimension> => ({
          parent: {
            part: null,
            offset: {
              x: { operator: "*", left: scaled<never>(0.5, sx), right: width },
              z: { operator: "*", left: scaled<never>(0.5, sz), right: length },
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
        (
          [tag, , , edge, inner],
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, IBedInputs.Dimension>[] => [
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
    sites: touching([
      ...SIDES.map(
        ([
          ,
          side,
          sign,
        ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeCrib.Affordance>, IBedInputs.Dimension> => ({
          id: `${side}RailGrip`,
          symmetry: "round",
          at: {
            part: `rail-${side}`,
            axes: "model",
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          aperture: BAR,
          length,
        }),
      ),
      {
        id: "top",
        at: { part: "mattress", align: { y: "max" } },
        width,
        depth: length,
      },
      ...declareLiftSites<IBedInputs.Dimension>({
        parts: {
          frontLeftGrip: "base-side-a",
          frontRightGrip: "base-side-b",
          rearLeftGrip: "base-side-a",
          rearRightGrip: "base-side-b",
        },
        along: "z",
        x: barRadius,
        z: build.gripInset,
        aperture: DECK,
      }),
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftRailGrip", "rightRailGrip"],
        ["frontLeftGrip", "frontRightGrip"],
        ["rearLeftGrip", "rearRightGrip"],
      ]),
    },
    physics: { mass, material: "composite", acoustic: "soft" },
  }, detail, BED_DRESS.crib);
}

/** A top rail between two points of the model's frame. */
function declareBar(
  diameter: number,
  color: string,
  id: string,
  from: { x: Value; y: Value; z: Value },
  to: { x: Value; y: Value; z: Value },
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension> {
  return {
    id,
    shape: {
      type: "strut",
      radius: scaled<never>(0.5, diameter),
      from: { part: null, offset: from },
      to: { part: null, offset: to },
    },
    color,
  };
}

/** An upright slat on its copy's frame, as high as the top rail's underside. */
function declareSlat(
  diameter: number,
  color: string,
  id: string,
  rise: Value,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, IBedInputs.Dimension> {
  return {
    id,
    shape: {
      type: "strut",
      radius: scaled<never>(0.5, diameter),
      from: { part: null },
      to: { part: null, offset: { y: rise } },
    },
    color,
  };
}

/**
 * The slats along one lower rail, spaced evenly over its `span` with half a step
 * at each end. Their count is the fewest whose clear gaps stay within the limit.
 */
function declareSlatRow(
  pitch: Value,
  id: string,
  base: string,
  along: "x" | "z",
  span: Value,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, IBedInputs.Dimension> {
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
      most: pitch,
    },
    first: 1,
  };
}
