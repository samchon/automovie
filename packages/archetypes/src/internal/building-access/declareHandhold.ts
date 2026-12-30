import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HANDHOLD_COLORS } from "./HANDHOLD_COLORS";

/**
 * A pole from the floor to the overhead rail's height, or a strap hanging from a
 * short run of that rail: a clamp round the rail, a tape, and a loop whose two
 * sides spread to the ends of the grip.
 *
 * The strap swings about the rail, and its tape bends along the rail.
 */
export function declareHandhold(
  params: AutoMovieArchetypeHandhold.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHandhold.Dimension>,
  build: AutoMovieArchetypeHandhold.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandhold.Affordance,
  AutoMovieArchetypeHandhold.Dimension
> {
  const colors = { ...HANDHOLD_COLORS, ...params.colors };
  const { kind, strap, id = "handhold", location } = params;
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const run = { dimension: "run" } as const;
  const tape = { dimension: "tape" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;

  if (kind === "pole")
    return {
      type: "model",
      id,
      location,
      name: "grab pole",
      draw,
      parts: [
        {
          id: "pole",
          color: colors.pole,
          surface: "steel",
          shape: {
            type: "strut",
            radius,
            from: { part: null },
            to: { part: null, offset: { y: height } },
          },
        },
      ],
      sites: touching([
        {
          id: "pole",
          symmetry: "round",
          at: {
            part: "pole",
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          aperture: diameter,
          length: height,
        },
      ]),
      physics: { mass, material: "steel", acoustic: "metal" },
    };

  const place = (
    x: IAutoMovieModelDeclaration.IBind<
      number,
      AutoMovieArchetypeHandhold.Dimension
    >,
    drop?: typeof length,
  ) => ({
    part: null,
    offset: { x, y: drop === undefined ? height : difference(height, drop) },
  });
  const sides = [
    { part: "loop-left", x: scaled<AutoMovieArchetypeHandhold.Dimension>(0.5, build.opening) },
    { part: "loop-right", x: scaled<AutoMovieArchetypeHandhold.Dimension>(-0.5, build.opening) },
  ] as const;
  return {
    type: "model",
    id,
    location,
    name: strap === undefined ? "hanging strap" : `hanging strap ${strap}`,
    draw,
    parts: [
      {
        id: "rail",
        color: colors.rail,
        surface: "steel",
        shape: {
          type: "strut",
          radius,
          from: place(scaled(-0.5, run)),
          to: place(scaled(0.5, run)),
        },
      },
      {
        id: "clamp",
        color: colors.strap,
        shape: {
          type: "strut",
          radius: sum(radius, build.clamp),
          from: place(scaled(-0.5, scaled(build.clampWidth, tape))),
          to: place(scaled(0.5, scaled(build.clampWidth, tape))),
        },
      },
      {
        id: "strap",
        color: colors.strap,
        shape: {
          type: "box",
          width: tape,
          height: difference(length, build.loop),
          depth: tape,
        },
      },
      ...sides.map(({ part, x }) => ({
        id: part,
        color: colors.strap,
        shape: {
          type: "strut" as const,
          section: { width: tape, depth: tape },
          from: { part: "strap", align: { y: "min" as const } },
          to: place(x, length),
        },
      })),
      {
        id: "grip",
        color: colors.strap,
        shape: {
          type: "strut",
          radius: scaled(0.5, tape),
          round: true,
          from: place(scaled<AutoMovieArchetypeHandhold.Dimension>(0.5, build.opening), length),
          to: place(scaled<AutoMovieArchetypeHandhold.Dimension>(-0.5, build.opening), length),
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "strap", align: { y: "max" } },
      },
    ],
    fits: [
      // The clamp wraps the rail, and the strap meets both on the rail's axis.
      { parts: ["rail", "clamp", "strap"], depth: sum(radius, build.clamp) },
      // The two sides of the loop meet the strap and the round grip on their ends.
      {
        parts: ["strap", "loop-left", "loop-right", "grip"],
        depth: scaled(0.5, tape),
      },
    ],
    joints: [
      {
        id: "swing",
        kind: "hinge",
        at: {
          part: "rail",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: build.swing,
        reverse: build.swing,
        carries: ["clamp", "strap"],
        rides: null,
      },
    ],
    bends: [
      {
        id: "tape",
        part: "strap",
        about: { x: 0, y: 0, z: 1 },
        turn: build.give,
        longest: tape,
        halvings: HALVINGS,
        carries: [...sides.map(({ part }) => part), "grip"],
      },
    ],
    sites: touching([
      {
        id: "rail",
        symmetry: "round",
        at: {
          part: "rail",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter,
        length: run,
      },
      {
        id: "strap",
        symmetry: "none",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: tape,
        length: build.opening,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}

/** Authored fineness: four links follow the curve of a tape. */
const HALVINGS: number = 2;
