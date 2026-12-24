import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { IStandingFittings } from "./IStandingFittings";
import { STANDING_BUILD } from "./STANDING_BUILD";
import type { StandingRailAffordance } from "./StandingRailAffordance";
import { touching } from "../contact-surfaces/touching";

/**
 * An overhead rail along the vehicle with straps that hang from it. The rail
 * hangs from the ceiling at both ends and between every two straps. Each
 * strap is a collar on the rail, a flat band and a loop handle, and swings
 * sideways about the rail.
 */
export function declareStandingRail(rail: {
  /** The rail's place across the vehicle, metres. */
  x: number;

  /** Where the rail starts along the vehicle, metres. */
  start: number;

  /** Where it ends, metres. */
  end: number;

  /** Height of the rail's middle, metres. */
  height: number;

  /** Height of the ceiling it hangs from, metres. */
  ceiling: number;

  /** The rail's radius, metres. */
  radius: number;

  /** How many straps share the rail's length evenly, and what they are made to. */
  fittings: IStandingFittings;
}): {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
  repeats: IAutoMovieModelRepeat[];
  sites: IAutoMovieModelSite<StandingRailAffordance>[];
} {
  const { x, start, end, height, ceiling, radius } = rail;
  const { straps } = rail.fittings;
  const { strap, railColor, strapColor }: IStandingFittings.IBuild = {
    ...STANDING_BUILD,
    ...rail.fittings.build,
  };
  const { drop, bar, half, shoulder, top, crown, band, collar: ring, swing } = strap;
  const steel = { color: railColor };
  const dark = { color: strapColor };
  const at = { part: null, offset: { x, y: height, z: start } } as const;
  const collar: number = radius + ring.fit + ring.wall;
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
          to: { part: null, offset: { y: ceiling - height } },
        },
        ...steel,
      },
      {
        id: "strap-collar",
        shape: {
          type: "tube",
          segments: 24,
          radii: "face",
          stations: [0, ring.length].map((y) => ({
            y,
            outer: collar,
            inner: radius + ring.fit,
          })),
        },
        ...dark,
      },
      {
        id: "strap-band",
        shape: {
          type: "strut",
          section: band,
          from: { part: null, offset: { y: top - drop } },
          to: {
            part: null,
            offset: { y: -(radius + ring.fit) - 0.5 * ring.wall },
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
            { x: 0, y: 0, z: -half },
            { x: 0, y: 0, z: half },
            { x: 0, y: shoulder, z: half },
            { x: 0, y: top, z: crown },
            { x: 0, y: top, z: -crown },
            { x: 0, y: shoulder, z: -half },
          ],
        },
        ...dark,
      },
    ],
    connections: [
      {
        parent: { part: null, turn: { x: 90 } },
        child: { part: "strap-collar", align: { y: "center" } },
      },
      {
        parent: { part: null, offset: { y: -drop } },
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
          length: end - start,
          space: "between",
        },
        count: straps + 1,
      },
      {
        parts: ["strap-collar", "strap-band", "strap-loop"],
        at,
        course: {
          type: "line",
          along: "z",
          align: "min",
          length: end - start,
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
            id: "strapHandle",
            kind: "handle",
            symmetry: "round",
            at: {
              part: "strap-loop",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            grip: "power",
            aperture: 2 * bar,
            length: 2 * (half - bar),
          },
        ]),
      },
    ],
    sites: [
      {
        // The hand closes on the rail from below.
        id: "overheadRail",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "overhead-rail",
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 2 * radius,
        length: end - start,
      },
    ],
  };
}
