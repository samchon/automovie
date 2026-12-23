import type {
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingCycle,
} from "@automovie/interface";

import { FOUR_LEGGED_RIG } from "./FOUR_LEGGED_RIG";
import { GROUND_RIG } from "./GROUND_RIG";

const instant = (id: string, offset?: number): IAutoMovieInstantReference => ({ type: "instant", id, ...(offset === undefined ? {} : { offset }) });
const line = (line: number): IAutoMovieStaging["location"] => ({ file: "horse.ts", line, column: 1 });
const PHASES: readonly (readonly [end: string, phase: number])[] = [
  ["fore-left", 0], ["hind-right", 0], ["fore-right", 0.5], ["hind-left", 0.5],
];

/** A horse trots along a bend: two pairs of legs, half a period apart. */
export const HORSE_TROTS_STAGING: IAutoMovieStaging = {
  type: "staging",
  id: "horse-trots",
  location: line(1),
  tolerance: { distance: 0.01, angle: 1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 },
  clearance: null,
  end: instant("stop"),
  bodies: [
    { id: "ground", location: line(2), rig: GROUND_RIG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    {
      id: "horse", location: line(3), rig: FOUR_LEGGED_RIG,
      start: {
        in: { type: "world" }, place: { position: { x: 0, y: 1.58, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { linear: { x: 0, y: 0, z: 3 } },
      },
    },
  ],
  statements: [
    { type: "instant", id: "start", location: line(10), at: { type: "second", second: 0 } },
    { type: "instant", id: "stop", location: line(11), bounds: [{ after: instant("start"), least: 3, most: 6 }] },
    {
      type: "path", id: "bend", location: line(12), during: { type: "interval", from: instant("start"), to: null },
      course: {
        type: "route", frame: { type: "body", body: "horse", frame: "croup" }, in: { type: "body", body: "ground", frame: "top" },
        pieces: [{ kind: "straight", length: 3 }, { kind: "clothoid", length: 2, curvature: 0.1 }, { kind: "turn", radius: 10, angle: 40 }],
        attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 }, bank: "balanced" },
      },
      pace: { type: "even", ramp: 0 },
    },
    {
      type: "cycle", id: "trot", location: line(13), from: instant("start"),
      until: { type: "moment", at: instant("stop"), pass: "finished" }, period: { least: 0.6, most: 0.9, prefers: 0.72 },
      members: [...PHASES.map(([end, phase], index): IAutoMovieStagingCycle.IMember => ({
        phase,
        statements: [
          { type: "instant" as const, id: `${end}-down`, location: line(20 + 10 * index) },
          { type: "instant" as const, id: `${end}-up`, location: line(21 + 10 * index), bounds: [{ after: instant(`${end}-down`), least: 0.2, prefers: 0.32 }] },
          {
            type: "relation" as const, id: `${end}-bears`, location: line(22 + 10 * index), meet: "surfaces" as const,
            during: { type: "interval" as const, from: instant(`${end}-down`), to: instant(`${end}-up`) },
            a: { type: "body" as const, body: "ground", frame: "top" }, b: { type: "body" as const, body: "horse", frame: `${end}-hoof` },
            hold: { x: { type: "rested" as const }, z: { type: "rested" as const }, turnY: { type: "rested" as const }, turnX: { type: "open" as const } },
            begin: { over: 0.04, clear: 0.06 }, end: { over: 0.04, clear: 0.06 },
          },
        ],
      })), {
        phase: 0,
        statements: [
          { type: "instant", id: "beat", location: line(60) },
          {
            type: "base", id: "sway", location: line(61), body: "horse", pace: { type: "keyed" },
            during: { type: "interval", from: instant("beat"), to: { type: "instant", id: "beat", later: 1 } },
            keys: [[0, 3], [0.5, -3], [1, 3]].map(([share, value]) => ({
              at: { type: "between", from: instant("beat"), to: { type: "instant", id: "beat", later: 1 }, share: share ?? 0 },
              values: [{ of: "back-side", value: value ?? 0 }],
            })),
          },
        ],
      }],
    },
    {
      type: "addition", id: "nod", location: line(70), during: { type: "interval", from: instant("start"), to: null }, ramp: 0.5,
      on: [{ type: "coordinate", coordinate: { body: "horse", of: "back-flex" }, factor: 2 }],
      law: { type: "wave", period: 0.36, sines: [{ amplitude: 1, phase: 0 }] },
    },
  ],
};
