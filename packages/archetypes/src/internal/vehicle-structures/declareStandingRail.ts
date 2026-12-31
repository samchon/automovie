import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { larger } from "../authored-measures/larger";
import { touching } from "../contact-surfaces/touching";
import type { IStandingFittings } from "./IStandingFittings";
import { STANDING_BUILD } from "./STANDING_BUILD";
import { STANDING_COLORS } from "./STANDING_COLORS";
import type { StandingRailAffordance } from "./StandingRailAffordance";

/**
 * An overhead rail along the vehicle with straps that hang from it. The rail
 * hangs from the ceiling at both ends and between every two straps. Each
 * strap is a collar on the rail, a flat band and a loop handle, and swings
 * sideways about the rail.
 */
export function declareStandingRail(rail: {
  /** The rail's place across the vehicle, metres. */
  x: IAutoMovieModelDeclaration.IExpression<never>;

  /** Where the rail starts along the vehicle, metres. */
  start: IAutoMovieModelDeclaration.IExpression<never>;

  /** Where it ends, metres. */
  end: IAutoMovieModelDeclaration.IExpression<never>;

  /** Height of the rail's middle, metres. */
  height: IAutoMovieModelDeclaration.IExpression<never>;

  /** Height of the ceiling it hangs from, metres. */
  ceiling: IAutoMovieModelDeclaration.IExpression<never>;

  /** The rail's radius, metres. */
  radius: IAutoMovieModelDeclaration.IExpression<never>;

  /** How many straps share the rail's length evenly, and what they are made to. */
  fittings: IStandingFittings;
}): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never>[];
  fits: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, never>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never>[];
  repeats: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, never>[];
  sites: IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<StandingRailAffordance>, never>[];
} {
  const { x, start, end, height, ceiling, radius } = rail;
  const { straps } = rail.fittings;
  const { strap }: IStandingFittings.IBuild = {
    ...STANDING_BUILD,
    ...rail.fittings.build,
  };
  const { drop, bar, half, shoulder, top, crown, band, collar: ring, swing } = strap;
  const colors = { ...STANDING_COLORS, ...rail.fittings.colors };
  const steel = { color: colors.rail };
  const dark = { color: colors.straps };
  const at = { part: null, offset: { x, y: height, z: start } } as const;
  const collar = sum<never>(sum<never>(radius, ring.fit), ring.wall);
  return {
    parts: [
      {
        id: "overhead-rail",
        shape: {
          type: "strut",
          radius,
          from: at,
          to: { part: null, offset: { x, y: height, z: end } },
        },
        ...steel,
      },
      {
        id: "rail-stay",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: difference<never>(ceiling, height) } },
        },
        ...steel,
      },
      {
        id: "strap-collar",
        shape: {
          type: "tube",
          radii: "face",
          stations: [0, ring.length].map((y) => ({
            y,
            outer: collar,
            inner: sum<never>(radius, ring.fit),
          })),
        },
        ...dark,
      },
      {
        id: "strap-band",
        shape: {
          type: "strut",
          section: band,
          from: { part: null, offset: { y: difference<never>(top, drop) } },
          to: {
            part: null,
            offset: { y: difference<never>(scaled<never>(-1, sum<never>(radius, ring.fit)), scaled<never>(0.5, ring.wall)) },
          },
        },
        ...dark,
      },
      {
        id: "strap-loop",
        shape: {
          type: "path",
          radius: bar,
          closed: true,
          round: true,
          points: [
            { x: 0, y: 0, z: scaled<never>(-1, half) },
            { x: 0, y: 0, z: half },
            { x: 0, y: shoulder, z: half },
            { x: 0, y: top, z: crown },
            { x: 0, y: top, z: scaled<never>(-1, crown) },
            { x: 0, y: shoulder, z: scaled<never>(-1, half) },
          ],
        },
        ...dark,
      },
    ],
    // The stays hang from the rail's middle, and each band is moulded to its collar and loop.
    fits: [
      { parts: ["overhead-rail", "rail-stay"], depth: radius },
      { parts: ["strap-collar", "strap-band", "strap-loop"], depth: larger(bar, ring.wall) },
    ],
    connections: [
      {
        parent: { part: null, turn: { x: 90 } },
        child: { part: "strap-collar", align: { y: "center" } },
      },
      {
        parent: { part: null, offset: { y: scaled<never>(-1, drop) } },
        child: { part: "strap-loop" },
      },
    ],
    repeats: [
      {
        parts: ["rail-stay"],
        at,
        course: {
          type: "line",
          along: "z",
          align: "min",
          length: difference<never>(end, start),
          space: "between",
        },
        count: sum<never>(straps, 1),
      },
      {
        parts: ["strap-collar", "strap-band", "strap-loop"],
        at,
        course: {
          type: "line",
          along: "z",
          align: "min",
          length: difference<never>(end, start),
          space: "around",
        },
        count: straps,
        first: 1,
        joints: [
          {
            id: "strapPendulum",
            kind: "hinge",
            at: {
              part: null,
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: 0, y: -1, z: 0 },
              },
            },
            travel: swing,
            reverse: swing,
            carries: ["strap-collar", "strap-band", "strap-loop"],
            rides: null,
          },
        ],
        sites: touching([
          {
            // The fingers go through the loop and close over its bar.
            id: "strapGrip",
            symmetry: "round",
            at: {
              part: "strap-loop",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            aperture: scaled<never>(2, bar),
            length: scaled<never>(2, difference<never>(half, bar)),
          },
        ]),
      },
    ],
    sites: [
      {
        // The hand closes on the rail from below.
        id: "overheadRail",
        symmetry: "round",
        at: {
          part: "overhead-rail",
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: scaled<never>(2, radius),
        length: difference<never>(end, start),
      },
    ],
  };
}
