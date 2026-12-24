import type {
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { EXCAVATOR_RIG } from "./EXCAVATOR_RIG";
import { GROUND_RIG } from "./GROUND_RIG";

const instant = (id: string, offset?: number): IAutoMovieInstantReference => ({ type: "instant", id, ...(offset === undefined ? {} : { offset }) });
const line = (line: number): IAutoMovieStaging["location"] => ({ file: "excavator.ts", line, column: 1 });

/** An excavator slews without stopping, then draws its teeth along a line below the ground. */
export const EXCAVATOR_DIGS_STAGING: IAutoMovieStaging = {
  type: "staging",
  id: "excavator-digs",
  location: line(1),
  tolerance: { distance: 0.01, angle: 0.5, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 },
  clearance: { margin: 0.05 },
  bodies: [
    { id: "ground", location: line(2), rig: GROUND_RIG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    {
      id: "excavator", location: line(3), rig: EXCAVATOR_RIG,
      start: {
        in: { type: "body", body: "ground", frame: "top" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        values: [{ of: "boom", value: -20 }, { of: "stick", value: 70 }, { of: "bucket", value: 30 }],
      },
    },
  ],
  statements: [
    { type: "instant", id: "start", location: line(10), at: { type: "second", second: 0 } },
    { type: "instant", id: "turned", location: line(11), at: { type: "second", second: 4 } },
    { type: "instant", id: "dug", location: line(12), bounds: [{ after: instant("turned"), least: 2 }] },
    ...["left", "right"].map((side, index): IAutoMovieStagingStatement => ({
      type: "relation", id: `${side}-bears`, location: line(20 + index), meet: "surfaces",
      during: { type: "interval", from: instant("start"), to: null },
      a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body: "excavator", frame: `track-${side}` },
      hold: {},
    })),
    {
      type: "meeting", id: "cuts", location: line(26), during: { type: "interval", from: instant("start"), to: null }, law: { type: "pass" },
      a: { bodies: ["ground"] }, b: { bodies: ["excavator"], only: [{ body: "excavator", part: "bucket" }] },
    },
    {
      type: "path", id: "slews", location: line(22), during: { type: "interval", from: instant("start"), to: instant("turned") },
      course: { type: "rate", coordinate: { body: "excavator", of: "slew" }, rate: 30 }, pace: { type: "even", ramp: 1 },
    },
    {
      type: "path", id: "draws", location: line(23), during: { type: "interval", from: instant("turned"), to: instant("dug") },
      course: {
        type: "points", frame: { type: "body", body: "excavator", frame: "teeth" }, in: { type: "body", body: "excavator", frame: "house" },
        points: [{ place: { x: 0, y: -1.2, z: 7 } }, { place: { x: 0, y: -1.4, z: 5 } }, { place: { x: 0, y: -0.9, z: 3.5 } }],
        attitude: { type: "free" },
      },
      pace: { type: "fastest", speed: 1, acceleration: 0.5 },
    },
    {
      type: "influence", id: "earth-resists", location: line(24), when: { type: "interval", from: instant("turned"), to: instant("dug") },
      law: { type: "force", at: { type: "body", body: "excavator", frame: "teeth" }, in: { type: "body", body: "excavator", frame: "house" }, force: { x: 0, y: 0, z: 30000 } },
    },
    {
      type: "condition", id: "within-strength", location: line(25), when: { type: "interval", from: instant("turned"), to: instant("dug") },
      that: { type: "within", measure: { type: "effort", coordinate: { body: "excavator", of: "stick" } }, within: { most: 1 }, tolerance: 0.01 },
    },
  ],
};
