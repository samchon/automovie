import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RESISTANCE_BAND_UNITS } from "./RESISTANCE_BAND_UNITS";
import { declareSwivel } from "./declareSwivel";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * A closed flat band: two bends with an upper and a lower run between them.
 *
 * The near bend stands at the origin. The far one slides away from it, and both
 * turn about the near one.
 */
export function createLoopBand(
  params: AutoMovieArchetypeResistanceBand.ILoopParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.resistanceBand, ...params.colors };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const opening = quantity<Dimension>("opening");
  const inside = scaled(0.5, opening);
  const outside = sum(inside, thickness);
  /** From a bend's axis to the middle of either run. */
  const run = sum(inside, scaled(0.5, thickness));
  const ends = [
    {
      part: "bend-near",
      grip: "near",
      hole: "nearLoop",
      z: 0,
      side: -1,
      arc: { from: 180, to: 360 },
    },
    {
      part: "bend-far",
      grip: "far",
      hole: "farLoop",
      z: length,
      side: 1,
      arc: { from: 0, to: 180 },
    },
  ] as const;
  const turns = { swing: "swing", aim: "aim", twist: "twist" } as const;
  const runs = [
    { name: "lower", side: -1 },
    { name: "upper", side: 1 },
  ] as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "resistanceBand",
    name: "loop resistance band",
    draw: {
      family: "resistanceBand",
      units: RESISTANCE_BAND_UNITS,
      seed,
      fixed: {
        length: params.length, stretch: params.stretch, mass: params.mass, pull: params.pull,
        width: params.width, thickness: params.thickness, opening: params.opening,
      },
      limits: {
        ...authoredLimits<Dimension>(RESISTANCE_BAND_UNITS, {
          length: "The loop has two ends.",
          stretch: "The band gives.",
          mass: "The band is weighed.",
          width: "The band is flat.",
          thickness: "The band is flat.",
        }),
        opening: {
          required: true, minimum: 0, maximum: null, unit: "m",
          source: "Clear distance between the two runs; 0 when they touch.",
        },
        pull: {
          minimum: 0, maximum: null, unit: "N",
          source: "The band draws back while it is longer than at rest.",
        },
      },
      constraints: [
        { terms: { thickness: 1, width: -1 }, maximum: 0, reason: "The band is no thicker than it is wide." },
      ],
    },
    parts: ends.map(({ part, arc }): Node<IAutoMovieModelElement> => ({
      id: part,
      color: colors.band,
      surface: "rubber",
      shape: {
        type: "tube",
        arc,
        stations: [
          { y: scaled(-0.5, width), inner: inside, outer: outside },
          { y: scaled(0.5, width), inner: inside, outer: outside },
        ],
      },
    })),
    connections: ends.map(({ part, z }) => ({
      // The bend's axis lies across the band, its angles running from the floor
      // over the far side to the top.
      parent: { part: null, offset: { y: outside, z }, turn: { z: -90 } },
      child: { part },
    })),
    joints: [
      ...declareSwivel<Affordance>(turns, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, null).map(
        ({ facing, ...hinge }): Node<IAutoMovieModelJoint<Affordance>> => ({
          ...hinge, kind: "hinge",
          at: { part: null, offset: { y: outside }, facing },
          carries: hinge.id === turns.twist ? ["bend-near"] : [],
        }),
      ),
      {
        id: "stretch",
        kind: "slider",
        at: {
          part: null,
          offset: { y: outside, z: length },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("stretch"),
        carries: ["bend-far"],
        rides: turns.twist,
      },
    ],
    ...(params.pull !== undefined && {
      // Twice as long, the band pulls with its measured force.
      rig: {
        coordinates: [{
          coordinate: { of: "stretch" },
          stiffness: { operator: "/", left: quantity<Dimension>("pull"), right: length },
        }],
      },
    }),
    lines: runs.map(({ name, side }): Node<IAutoMovieModelLine> => ({
      id: `run-${name}`,
      color: colors.band,
      section: { width, thickness, across: { x: 1, y: 0, z: 0 } },
      from: { part: "bend-near", axes: "model", offset: { y: scaled(side, run) } },
      to: { part: "bend-far", axes: "model", offset: { y: scaled(side, run) } },
    })),
    sites: touching(ends.flatMap((
      { part, grip, hole, side },
    ): Node<IAutoMovieModelSite<Affordance>>[] => [
      {
        id: grip,
        symmetry: "half",
        at: {
          part, axes: "model",
          facing: { out: { x: 0, y: 0, z: side }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: scaled(2, outside),
        length: width,
      },
      ...(params.opening === 0
        ? []
        : [
            {
              id: hole,
              at: {
                part, axes: "model",
                facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: side } },
              },
              radius: inside,
            } satisfies Node<IAutoMovieModelSite<Affordance>>,
          ]),
      ...(grip === "near"
        ? [
            {
              id: "tread",
              at: {
                part, axes: "model", offset: { y: outside },
                facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
              },
              width,
              depth: scaled(2, outside),
            } satisfies Node<IAutoMovieModelSite<Affordance>>,
          ]
        : []),
    ])),
    physics: { mass: quantity<Dimension>("mass"), material: "rubber" },
  };
}
type Affordance = AutoMovieArchetypeResistanceBand.Affordance;
type Dimension = AutoMovieArchetypeResistanceBand.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
