import type {
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { GROUND_RIG } from "./GROUND_RIG";
import { TWO_LEGGED_RIG } from "./TWO_LEGGED_RIG";

const instant = (id: string, offset?: number): IAutoMovieInstantReference => ({ type: "instant", id, ...(offset === undefined ? {} : { offset }) });
const line = (line: number): IAutoMovieStaging["location"] => ({ file: "person.ts", line, column: 1 });

/** A person stands, reaches down to a crate, takes it and lifts it to a height. */
export const PERSON_LIFTS_STAGING: IAutoMovieStaging = {
  type: "staging",
  id: "person-lifts",
  location: line(1),
  tolerance: { distance: 0.005, angle: 0.5, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 },
  clearance: { margin: 0, except: [] },
  end: instant("raised", 1),
  bodies: [
    { id: "ground", location: line(2), rig: GROUND_RIG, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    { id: "person", location: line(3), rig: TWO_LEGGED_RIG, start: { in: { type: "world" }, place: { position: { x: 0, y: 1.42, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    {
      id: "crate", location: line(4),
      start: { in: { type: "body", body: "ground", frame: "top" }, place: { position: { x: -0.2, y: 0, z: 0.45 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      rig: {
        type: "rig", id: "crate", location: line(5),
        materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "crate",
          mass: { mass: 6, centre: { x: 0, y: 0.15, z: 0 }, moments: { x: 0.09, y: 0.09, z: 0.09 }, products: { x: 0, y: 0, z: 0 } },
          solids: [{ kind: "box", id: "box", material: "wood", halfExtents: { x: 0.15, y: 0.15, z: 0.15 }, transform: { position: { x: 0, y: 0.15, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
        }],
        sites: [
          { id: "under", on: { type: "link", id: "crate", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, surface: { type: "patch", outline: [{ x: -0.15, z: -0.15 }, { x: 0.15, z: -0.15 }, { x: 0.15, z: 0.15 }, { x: -0.15, z: 0.15 }] }, material: "wood" },
          { id: "handle", on: { type: "link", id: "crate", frame: { position: { x: 0, y: 0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, surface: { type: "line", points: [{ x: -0.05, y: 0, z: 0 }, { x: 0.05, y: 0, z: 0 }], closed: false, radius: 0.01 }, material: "wood" },
        ],
      },
    },
  ],
  statements: [
    { type: "instant", id: "start", location: line(10), at: { type: "second", second: 0 } },
    { type: "instant", id: "taken", location: line(11), bounds: [{ after: instant("start"), least: 0.4, prefers: 0.9 }] },
    { type: "instant", id: "lifted", location: line(12), bounds: [{ after: instant("taken"), least: 0.1, most: 0.3 }] },
    { type: "instant", id: "raised", location: line(13), bounds: [{ after: instant("lifted"), prefers: 1 }] },
    ...["left", "right"].map((side, index): IAutoMovieStagingStatement => ({
      type: "relation", id: `${side}-stands`, location: line(20 + index),
      during: { type: "interval", from: instant("start"), to: null },
      a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body: "person", frame: `${side}-sole` },
      meet: "surfaces",
    })),
    {
      type: "relation", id: "crate-rests", location: line(22), meet: "surfaces",
      during: { type: "interval", from: instant("start"), to: instant("lifted") },
      a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body: "crate", frame: "under" },
    },
    {
      type: "relation", id: "holds", location: line(23), meet: "frames",
      during: { type: "interval", from: instant("taken"), to: null },
      a: { type: "body", body: "person", frame: "palm" }, b: { type: "body", body: "crate", frame: "handle" },
      hold: { turnX: { type: "open" }, turnY: { type: "kept", at: instant("taken") } },
      begin: { over: 0.1, clear: 0.05 },
    },
    {
      type: "goal", id: "high", location: line(30), when: { type: "moment", at: instant("raised") },
      aim: {
        type: "measure",
        measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "crate", frame: "under" }, along: { x: 0, y: 1, z: 0 } },
        within: { least: 0.6, most: 0.6 },
      },
    },
    {
      type: "condition", id: "stands", location: line(31), required: true, when: { type: "interval", from: instant("start"), to: null },
      that: { type: "within", measure: { type: "support", bodies: ["person", "crate"] }, within: { least: 0 } },
    },
  ],
};
