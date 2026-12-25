import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { playSteps } from "../leg-solving/playSteps";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { layWays } from "../way-playing/layWays";

const ORIGIN = { x: 0, y: 0, z: 0 } as const;
const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;

const VICE: IAutoMovieRig = {
  type: "rig",
  id: "vice",
  links: [
    { id: "bed", mass: null, solids: [] },
    ...(
      [
        { id: "left", sign: 1 },
        { id: "right", sign: -1 },
      ] as const
    ).map(
      ({ id, sign }): IAutoMovieRigLink => ({
        id: `${id}Jaw`,
        mass: {
          mass: 0.2,
          centre: ORIGIN,
          moments: { x: 1e-4, y: 1e-4, z: 1e-4 },
          products: ORIGIN,
        },
        solids: [
          {
            kind: "box",
            id: `${id}Hull`,
            material: "steel",
            halfExtents: { x: 0.01, y: 0.03, z: 0.03 },
            transform: {
              position: { x: 0.01 * sign, y: 0, z: 0 },
              rotation: STILL,
            },
          },
        ],
      }),
    ),
  ],
  materials: [
    { id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 },
  ],
  joints: (
    [
      { id: "left", sign: 1 },
      { id: "right", sign: -1 },
    ] as const
  ).map(
    ({ id, sign }): IAutoMovieRigJoint => ({
      id,
      parent: "bed",
      child: `${id}Jaw`,
      frame: { position: ORIGIN, rotation: STILL },
      motion: {
        type: "axes",
        axes: [
          {
            id: "along",
            motion: "slide",
            direction: { x: sign, y: 0, z: 0 },
            range: { least: 0, most: 0.1 },
            rest: 0.08,
          },
        ],
      },
    }),
  ),
};

const BLOCK: IAutoMovieRig = {
  type: "rig",
  id: "block",
  materials: [
    { id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 },
  ],
  links: [
    {
      id: "box",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "hull",
          material: "wood",
          halfExtents: { x: 0.02, y: 0.05, z: 0.05 },
          transform: { position: ORIGIN, rotation: STILL },
        },
      ],
    },
  ],
};

describe("solidsAt", (): void => {
  test("explicit clearance goal closes a jaw to the surface of a solid block", (): void => {
    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "closing-vice",
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "close" },
      bodies: [
        {
          id: "vice",
          rig: VICE,
          fixed: true,
          start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } },
        },
        {
          id: "block",
          rig: BLOCK,
          fixed: true,
          start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "open", at: { type: "second", second: 0.4 } },
        { type: "instant", id: "closed", at: { type: "second", second: 1 } },
        { type: "instant", id: "close", at: { type: "second", second: 2 } },
        {
          type: "meeting",
          id: "solid",
          during: {
            type: "interval",
            from: { type: "instant", id: "start" },
            to: { type: "instant", id: "close" },
          },
          a: { bodies: ["vice"], only: [{ body: "vice", part: "leftJaw" }] },
          b: { bodies: ["block"] },
          law: { type: "solid", depth: 0.001 },
        },
        {
          type: "goal",
          id: "opens0",
          when: { type: "moment", at: { type: "instant", id: "open" } },
          approach: { from: { type: "instant", id: "start" } },
          aim: {
            type: "measure",
            measure: {
              type: "coordinate",
              coordinate: { body: "vice", of: "left" },
            },
            within: { least: 0.09, most: 0.09 },
            tolerance: 0.001,
          },
        },
        {
          type: "goal",
          id: "closes0",
          when: {
            type: "interval",
            from: { type: "instant", id: "closed" },
            to: { type: "instant", id: "close" },
          },
          by: [{ body: "vice", of: "left" }],
          approach: { from: { type: "instant", id: "open" } },
          aim: {
            type: "measure",
            measure: {
              type: "clearance",
              a: { bodies: ["vice"], only: [{ body: "vice", part: "leftJaw" }] },
              b: { bodies: ["block"] },
            },
            within: { most: 0 },
            tolerance: 0.001,
          },
        },
      ],
    };

    const passes = bindPasses();
    const opened = readDeclaration({
      passes,
      staging,
      rig: () => {
        throw new Error("unexpected reference");
      },
    });
    assert.ok(opened.success, JSON.stringify(opened));
    const laid = layWays({ passes, ...opened.value });
    assert.ok(laid.success, JSON.stringify(laid));
    const state = {
      durations: [],
      limits: new Map(),
      wanted: [],
      counts: new Map(),
    };
    const timed = setTimes({
      passes,
      ...opened.value,
      ways: laid.value,
      state,
    });
    assert.ok(timed.success, JSON.stringify(timed));
    const played = playSteps(timed.value, state, null);
    assert.equal(played.type, "played");
    const written = passes.writeMotion("closing", {
      staging: played.timed.staging,
      schedule: played.timed.schedule,
      pieces: played.movement.pieces,
      loose: [],
      events: [],
    });
    assert.ok(written.success, JSON.stringify(written));
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value });
    assert.ok(player.success);
    const atOpen = player.value.read({ second: 0.4, side: "right" }).bodies[0]!;
    const atClosed = player.value.read({ second: 1.0, side: "right" }).bodies[0]!;
    assert.equal(atOpen.type, "present");
    assert.equal(atClosed.type, "present");
    assert.ok(Math.abs(atOpen.values[0]! - 0.09) <= 0.002, `open=${atOpen.values[0]}`);
    assert.ok(
      Math.abs(atClosed.values[0]! - 0.02) <= 0.0021,
      `closed=${atClosed.values[0]}`,
    );
  });
});
