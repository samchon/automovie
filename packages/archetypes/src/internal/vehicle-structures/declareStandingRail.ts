import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { StandingRailAffordance } from "./StandingRailAffordance";
import { touching } from "../contact-surfaces/touching";

const STEEL = { color: "#bfc8ce" } as const;
const DARK = { color: "#2d343a" } as const;

/** The grip bar's middle below the rail's, metres. */
const DROP: number = 0.25;

/** Radius of the round bar the loop handle is bent from, metres. */
const LOOP_BAR: number = 0.011;

/** Half the grip bar's length between the loop's corners, metres. */
const LOOP_HALF: number = 0.07;

/** Height of the loop's shoulders and of its top above the grip bar, metres. */
const LOOP_SHOULDER: number = 0.065;
const LOOP_TOP: number = 0.1;

/** Half the length of the loop's top, which the band goes round, metres. */
const LOOP_CROWN: number = 0.025;

/** The band's thickness across the vehicle and its width along it, metres. */
const BAND = { width: 0.004, depth: 0.035 } as const;

/** The collar's length along the rail, its wall and its running fit, metres. */
const COLLAR: number = 0.045;
const COLLAR_WALL: number = 0.005;
const COLLAR_FIT: number = 0.0005;

/** Swing of a strap to either side of upright, degrees. */
const SWING: number = 30;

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

  /** How many straps share the rail's length evenly. */
  straps: number;
}): {
  parts: IAutoMovieModelElement[];
  connections: IAutoMovieModelConnection[];
  repeats: IAutoMovieModelRepeat[];
  sites: IAutoMovieModelSite<StandingRailAffordance>[];
} {
  const { x, start, end, height, ceiling, radius, straps } = rail;
  const at = { part: null, offset: { x, y: height, z: start } } as const;
  const collar: number = radius + COLLAR_FIT + COLLAR_WALL;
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
        ...STEEL,
      },
      {
        id: "rail-stay",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: ceiling - height } },
        },
        ...STEEL,
      },
      {
        id: "strap-collar",
        shape: {
          type: "tube",
          segments: 24,
          radii: "face",
          stations: [0, COLLAR].map((y) => ({
            y,
            outer: collar,
            inner: radius + COLLAR_FIT,
          })),
        },
        ...DARK,
      },
      {
        id: "strap-band",
        shape: {
          type: "strut",
          section: BAND,
          from: { part: null, offset: { y: LOOP_TOP - DROP } },
          to: {
            part: null,
            offset: { y: -(radius + COLLAR_FIT) - 0.5 * COLLAR_WALL },
          },
        },
        ...DARK,
      },
      {
        id: "strap-loop",
        shape: {
          type: "path",
          radius: LOOP_BAR,
          closed: true,
          round: true,
          points: [
            { x: 0, y: 0, z: -LOOP_HALF },
            { x: 0, y: 0, z: LOOP_HALF },
            { x: 0, y: LOOP_SHOULDER, z: LOOP_HALF },
            { x: 0, y: LOOP_TOP, z: LOOP_CROWN },
            { x: 0, y: LOOP_TOP, z: -LOOP_CROWN },
            { x: 0, y: LOOP_SHOULDER, z: -LOOP_HALF },
          ],
        },
        ...DARK,
      },
    ],
    connections: [
      {
        parent: { part: null, turn: { x: 90 } },
        child: { part: "strap-collar", align: { y: "center" } },
      },
      {
        parent: { part: null, offset: { y: -DROP } },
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
            travel: SWING,
            reverse: SWING,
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
            aperture: 2 * LOOP_BAR,
            length: 2 * (LOOP_HALF - LOOP_BAR),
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
