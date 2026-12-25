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
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { layWays } from "../way-playing/layWays";
import { solveSecond } from "./solveSecond";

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

  for (const mode of ["shared-margin", "explicit-margin", "second-carried-link"] as const) {
    test(`carried payload retains clearance against fixed obstacle (${mode})`, (): void => {
      const carrierRig: IAutoMovieRig = {
        type: "rig",
        id: "carrier",
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [
          {
            id: "base",
            mass: { mass: 1, centre: ORIGIN, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN },
            solids: [],
          },
        ],
        sites: [{ id: "mount", on: { type: "link", id: "base", frame: { position: ORIGIN, rotation: STILL } }, surface: { type: "point" } }],
      };
      const payloadRig: IAutoMovieRig =
        mode === "second-carried-link"
          ? {
              type: "rig",
              id: "payload",
              materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
              links: [
                {
                  id: "hub",
                  mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN },
                  solids: [],
                },
                {
                  id: "bumper",
                  mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN },
                  solids: [
                    {
                      kind: "box",
                      id: "bumperHull",
                      material: "steel",
                      halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
                      transform: { position: ORIGIN, rotation: STILL },
                    },
                  ],
                },
              ],
              joints: [
                {
                  id: "fixedArm",
                  parent: "hub",
                  child: "bumper",
                  frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
                  motion: { type: "axes", axes: [] },
                },
              ],
              sites: [{ id: "attach", on: { type: "link", id: "hub", frame: { position: ORIGIN, rotation: STILL } }, surface: { type: "point" } }],
            }
          : {
              type: "rig",
              id: "payload",
              materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
              links: [
                {
                  id: "hub",
                  mass: { mass: 0.4, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN },
                  solids: [
                    {
                      kind: "box",
                      id: "payloadHull",
                      material: "steel",
                      halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
                      transform: { position: ORIGIN, rotation: STILL },
                    },
                  ],
                },
              ],
              sites: [{ id: "attach", on: { type: "link", id: "hub", frame: { position: ORIGIN, rotation: STILL } }, surface: { type: "point" } }],
            };
      const obstacleRig: IAutoMovieRig = {
        type: "rig",
        id: "obstacle",
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [
          {
            id: "post",
            mass: null,
            solids: [
              {
                kind: "box",
                id: "postHull",
                material: "steel",
                halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
                transform: { position: ORIGIN, rotation: STILL },
              },
            ],
          },
        ],
      };
      const margin: number = 0.04;
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: `carried-clearance-${mode}`,
        tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: mode === "explicit-margin" ? null : { margin },
        end: { type: "instant", id: "end" },
        bodies: [
          {
            id: "carrier",
            rig: carrierRig,
            start: { in: { type: "world" }, place: { position: { x: 0.05, y: 0.11, z: 0 }, rotation: STILL } },
          },
          {
            id: "payload",
            rig: payloadRig,
            start: { in: { type: "world" }, place: { position: { x: 0.05, y: 0.11, z: 0 }, rotation: STILL } },
          },
          {
            id: "obstacle",
            rig: obstacleRig,
            fixed: true,
            start: { in: { type: "world" }, place: { position: { x: 0.16, y: 0, z: 0 }, rotation: STILL } },
          },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          {
            type: "relation",
            id: "holds",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            a: { type: "body", body: "carrier", frame: "mount" },
            b: { type: "body", body: "payload", frame: "attach" },
            meet: "frames",
            lead: 1,
          },
          ...(mode === "explicit-margin"
            ? [
                {
                  type: "meeting" as const,
                  id: "clear",
                  during: { type: "interval" as const, from: { type: "instant" as const, id: "start" }, to: { type: "instant" as const, id: "end" } },
                  a: { bodies: ["payload"] },
                  b: { bodies: ["obstacle"] },
                  law: { type: "clear" as const, margin },
                },
              ]
            : []),
          {
            // Goal pulls carrier toward x = 0.05 (leaving only 0.01 m gap to obstacle at x = 0.16,
            // while lateral Y is open so carrier can slide aside in Y to honor the 0.04 m clearance).
            type: "goal",
            id: "reachX",
            when: { type: "moment", at: { type: "instant", id: "end" } },
            aim: {
              type: "frame",
              frame: { type: "body", body: "carrier", frame: "mount" },
              in: { type: "world" },
              hold: {
                x: { type: "held", value: 0.05 },
                y: { type: "open" },
                z: { type: "held", value: 0 },
                turnX: { type: "held", value: 0 },
                turnY: { type: "held", value: 0 },
                turnZ: { type: "held", value: 0 },
              },
            },
          },
        ],
      };

      const basePasses = bindPasses();
      let sawPayloadObstaclePair: boolean = false;
      const spyPasses = {
        ...basePasses,
        solvePose: (
          unit: string,
          asked: Parameters<typeof basePasses.solvePose>[1],
        ) => {
          if (asked.solids !== null) {
            const payloadFirst: number = asked.solids.first[1]!;
            const obstacleFirst: number = asked.solids.first[2]!;
            const payloadEnd: number = payloadFirst + asked.staging.bodies[1]!.rig.links.length;
            const obstacleEnd: number = obstacleFirst + asked.staging.bodies[2]!.rig.links.length;
            for (const { pair } of asked.solids.pairs) {
              const aIsPayload: boolean = pair.a >= payloadFirst && pair.a < payloadEnd;
              const bIsPayload: boolean = pair.b >= payloadFirst && pair.b < payloadEnd;
              const aIsObstacle: boolean = pair.a >= obstacleFirst && pair.a < obstacleEnd;
              const bIsObstacle: boolean = pair.b >= obstacleFirst && pair.b < obstacleEnd;
              if ((aIsPayload && bIsObstacle) || (bIsPayload && aIsObstacle))
                sawPayloadObstaclePair = true;
            }
          }
          return basePasses.solvePose(unit, asked);
        },
      };
      const opened = readDeclaration({
        passes: spyPasses,
        staging,
        rig: () => {
          throw new Error("unexpected reference");
        },
      });
      assert.ok(opened.success, JSON.stringify(opened));
      const laid = layWays({ passes: spyPasses, ...opened.value });
      assert.ok(laid.success, JSON.stringify(laid));
      const state = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
      const timed = setTimes({ passes: spyPasses, ...opened.value, ways: laid.value, state });
      assert.ok(timed.success, JSON.stringify(timed));
      const nearPose = {
        bodies: [
          {
            body: 0,
            root: { position: { x: 0.05, y: 0.11, z: 0 }, rotation: STILL },
            values: new Float64Array(0),
            velocity: { linear: ORIGIN, angular: ORIGIN },
            rates: new Float64Array(0),
          },
          {
            body: 1,
            root: { position: { x: 0.05, y: 0.11, z: 0 }, rotation: STILL },
            values: new Float64Array(0),
            velocity: { linear: ORIGIN, angular: ORIGIN },
            rates: new Float64Array(0),
          },
          {
            body: 2,
            root: { position: { x: 0.16, y: 0, z: 0 }, rotation: STILL },
            values: new Float64Array(0),
            velocity: { linear: ORIGIN, angular: ORIGIN },
            rates: new Float64Array(0),
          },
        ],
      };
      const base = layBase(timed.value);
      assert.ok(base.success, JSON.stringify(base));
      const knot = solveSecond(timed.value, {
        unit: "carried-clearance",
        second: 1,
        pieces: base.value.pieces,
        open: [{ body: 0, root: true, coordinates: new Int32Array(0) }],
        stated: () => false,
        solved: [],
        near: nearPose,
      });
      assert.ok(knot.success, JSON.stringify(knot));
      assert.equal(sawPayloadObstaclePair, true, "payload-obstacle clearance pair must reach solvePose");
      const payloadPos = knot.value.pose.bodies.find(({ body }) => body === 1)!.root.position;
      // Box half-extents are 0.05 on both payload and obstacle (at x=0.16, y=0): Chebyshev/Euclidean gap >= margin - tol.
      const dx: number = Math.max(0, Math.abs(payloadPos.x - 0.16) - 0.1);
      const dy: number = Math.max(0, Math.abs(payloadPos.y - 0) - 0.1);
      const dz: number = Math.max(0, Math.abs(payloadPos.z - 0) - 0.1);
      const gapSq: number = dx * dx + dy * dy + dz * dz;
      const minGap: number = margin - 0.002;
      assert.ok(gapSq >= minGap * minGap, `expected payload-obstacle gap^2 >= ${minGap * minGap}, got ${gapSq} at ${JSON.stringify(payloadPos)}`);
    });
  }
});
