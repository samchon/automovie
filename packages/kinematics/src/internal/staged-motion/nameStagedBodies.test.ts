import type { IAutoMovieFilmView, IAutoMovieResolvedRig, IAutoMovieStagedBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagedNaming } from "../../services/AutoMovieKinematicsStagedNaming";

/** A lamp on a hinge with a dimmer, a cord of three points and a pull chain of joints. */
const RIG: IAutoMovieResolvedRig = {
  rig: {
    type: "rig", id: "lamp",
    links: [{ id: "foot", mass: null, solids: [] }, { id: "head", mass: null, solids: [] }],
    loose: [
      { type: "joints", id: "chain", joints: ["neck"] },
      { type: "cord", id: "cable", rest: new Float64Array(9), fixed: [], material: "rubber", closed: false,
        radius: 0.003, density: 0.05, stretch: null, bend: 0, twist: 0 },
    ],
  },
  digest: "", mass: null,
  links: [
    { id: "foot", parent: -1, last: 1, joint: -1, first: -1, count: 0 },
    { id: "head", parent: 0, last: 1, joint: 0, first: 0, count: 1 },
  ],
  coordinates: [
    { of: "neck", axis: "nod", link: 1, motion: "turn", unit: "deg", least: -90, most: 90, rest: 0, by: null },
    { of: "dimmer", axis: null, link: -1, motion: "channel", unit: "share", least: 0, most: 1, rest: 0, by: null },
  ],
  sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [],
};

function body(id: string): IAutoMovieStagedBody {
  return { id, rig: RIG, exists: [], coordinates: Int32Array.of(-1, -1), still: new Float64Array(2), placements: [], loose: [] };
}

test("names every link, coordinate and loose part of a body, and keeps an absent one", (): void => {
  const staged: IAutoMovieFilmView.IStaged = {
    motion: {
      type: "staged-motion", staging: "room", digest: "", interval: { start: 0, end: 1 },
      curves: [], orders: [], relations: [], events: [], instants: [],
      bodies: [body("left"), body("right")],
    },
    sample: {
      second: 0.5, side: "right", relations: new Int32Array(),
      bodies: [
        { type: "absent" },
        {
          type: "present", velocities: null, rates: null, looseSpeeds: null, cells: [null, null],
          frames: Float64Array.of(1, 2, 3, 0, 0, 0, 1, 4, 5, 6, 0.6, 0, 0, 0.8),
          values: Float64Array.of(30, 0.25),
          loose: [new Float32Array(), Float32Array.of(1, 0, -2, 3, -0.5, -1, 2, 0.5, -4)],
        },
      ],
    },
  };
  assert.deepEqual(AutoMovieKinematicsStagedNaming.bodies(staged), {
    left: null,
    right: {
      links: {
        foot: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        head: { position: { x: 4, y: 5, z: 6 }, rotation: { x: 0.6, y: 0, z: 0, w: 0.8 } },
      },
      coordinates: [
        { of: "neck", axis: "nod", unit: "deg", value: 30 },
        { of: "dimmer", axis: null, unit: "share", value: 0.25 },
      ],
      loose: { cable: { points: 3, min: { x: 1, y: -0.5, z: -4 }, max: { x: 3, y: 0.5, z: -1 } } },
    },
  });
});

test("encloses an empty loose point buffer with finite zero bounds", (): void => {
  const staged: IAutoMovieFilmView.IStaged = {
    motion: {
      type: "staged-motion", staging: "room", digest: "", interval: { start: 0, end: 1 },
      curves: [], orders: [], relations: [], events: [], instants: [],
      bodies: [body("lamp")],
    },
    sample: {
      second: 0, side: "right", relations: new Int32Array(),
      bodies: [
        {
          type: "present", velocities: null, rates: null, looseSpeeds: null, cells: [null, null],
          frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1),
          values: Float64Array.of(0, 0),
          loose: [new Float32Array(), new Float32Array()],
        },
      ],
    },
  };
  assert.deepEqual(AutoMovieKinematicsStagedNaming.bodies(staged).lamp?.loose.cable, {
    points: 0,
    min: { x: 0, y: 0, z: 0 },
    max: { x: 0, y: 0, z: 0 },
  });
});
