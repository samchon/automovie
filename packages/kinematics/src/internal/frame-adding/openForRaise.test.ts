import type { IAutoMovieDirections, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { openForRaise } from "./openForRaise";

const OPEN_TURNS: IAutoMovieDirections = {
  turnX: { type: "open" },
  turnY: { type: "open" },
  turnZ: { type: "open" },
};

const ARM_RIG: IAutoMovieRig = {
  type: "rig",
  id: "arm",
  links: [
    { id: "base", mass: null, solids: [] },
    { id: "foot", mass: null, solids: [] },
    { id: "hand", mass: null, solids: [] },
  ],
  joints: [
    {
      id: "ankle",
      parent: "base",
      child: "foot",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "pitch", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -45, most: 45 }, rest: 0 }],
      },
    },
    {
      id: "shoulder",
      parent: "base",
      child: "hand",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }],
      },
    },
  ],
  sites: [
    { id: "sole", surface: { type: "point" }, on: { type: "link", id: "foot", frame: TRIAL_ORIGIN } },
    { id: "palm", surface: { type: "point" }, on: { type: "link", id: "hand", frame: TRIAL_ORIGIN } },
  ],
};

describe("Open unknowns and held links for frame additions", (): void => {
  test.each([
    { given: "base", part: undefined, moves: true },
    { given: "base", part: "palm", moves: false },
    { given: "path", part: undefined, moves: false },
    { given: "path", part: "palm", moves: false },
  ] as const)("a root placed by a $given moves for an addition over $part: $moves", ({ given, part, moves }): void => {
    const during = spanOf(atMoment("begin"), atMoment("end"));
    const ahead = { x: 0, y: 0, z: 1 };
    withTimed({
      ...TRIAL_SETTING,
      id: "layered",
      end: atMoment("end"),
      bodies: [placeBody("arm", ARM_RIG)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        given === "base"
          ? baseOf("travels", "arm", during, [], {
              root: {
                in: TRIAL_WORLD,
                keys: [
                  { at: atMoment("begin"), place: TRIAL_ORIGIN },
                  { at: atMoment("end"), place: { ...TRIAL_ORIGIN, position: ahead } },
                ],
              },
            })
          : {
              type: "path",
              id: "travels",
              during,
              pace: { type: "eased" },
              course: {
                type: "points",
                frame: onBody("arm"),
                in: TRIAL_WORLD,
                attitude: { type: "keyed", keys: [{ at: atMoment("begin"), rotation: TRIAL_ORIGIN.rotation }] },
                points: [{ place: TRIAL_ORIGIN.position }, { place: ahead }],
              },
            },
        {
          type: "addition",
          id: "sinks",
          during,
          ramp: 0,
          law: { type: "wave", period: 2, sines: [{ amplitude: 0.03, phase: 0 }] },
          on: [{ type: "frame", frame: onBody("arm", part), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 } }],
        },
      ],
    }, (timed) => {
      const addition: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "addition");
      const { part: { unknowns } } = openForRaise(timed, [], [addition], new Set([0]), { start: 0, end: 2 });
      assert.equal(unknowns.some(({ root }) => root), moves);
      // The hand still follows with the joint that leads to it.
      if (part === "palm") assert.deepEqual(unknowns.map(({ coordinates }) => [...coordinates]), [[1]]);
    });
  });

  test("a tied link directly targeted by a frame addition is not locked in held, while other tied links remain held", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "handshake",
      end: atMoment("end"),
      bodies: [
        placeBody("giver", ARM_RIG, {}, true),
        placeBody("taker", ARM_RIG, {}, true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation" as const,
          id: "stands",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: TRIAL_WORLD,
          b: onBody("giver", "sole"),
          hold: OPEN_TURNS,
        },
        {
          type: "relation" as const,
          id: "clasps",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("giver", "palm"),
          b: onBody("taker", "palm"),
          hold: OPEN_TURNS,
        },
        {
          type: "addition" as const,
          id: "shakes",
          during: spanOf(atMoment("begin"), atMoment("end")),
          ramp: 0,
          law: { type: "wave" as const, period: 0.4, sines: [{ amplitude: 0.03, phase: 0 }] },
          on: [
            { type: "frame" as const, frame: onBody("giver", "palm"), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 } },
            { type: "frame" as const, frame: onBody("taker", "palm"), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 } },
          ],
        },
      ],
    };
    withTimed(staging, (timed) => {
      const interval = { start: 0, end: 2 };
      const pieces = [0, 1].map((body) => ({
        body,
        interval,
        holder: -1,
        place: standCurve("place", [0, 0, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null, null],
        still: new Float64Array(2),
      }));
      const additionIndex: number = timed.staging.statements.findIndex(
        ({ statement }) => statement.type === "addition",
      );
      const opened = openForRaise(
        timed,
        pieces,
        [additionIndex],
        new Set([0, 1]),
        interval,
      );
      // Both targeted palms (link 2 on giver and taker) must NOT be locked in `held`,
      // and the full-interval `clasps` relation is enforced via `part.statements`.
      assert.equal(
        opened.held.some(({ body, link }) => (body === 0 || body === 1) && link === 2),
        false,
      );
      const claspIndex: number = timed.staging.statements.findIndex(
        ({ address }) => address.path[0] === "clasps",
      );
      assert.equal(opened.part.statements.includes(claspIndex), true);
      // The non-targeted foot (link 1 on giver, tied by `stands`) MUST remain in `held`.
      assert.equal(
        opened.held.some(({ body, link }) => body === 0 && link === 1),
        true,
      );
    });
  });

  test("a full-interval sliding relation on a targeted link is kept in part.statements instead of a 6-DOF held lock", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "stroke-on-surface",
      end: atMoment("end"),
      bodies: [placeBody("arm", ARM_RIG, {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation" as const,
          id: "rests",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: TRIAL_WORLD,
          b: onBody("arm", "palm"),
          hold: { ...OPEN_TURNS, z: { type: "open" as const } },
        },
        {
          type: "addition" as const,
          id: "strokes",
          during: spanOf(atMoment("begin"), atMoment("end")),
          ramp: 0,
          law: { type: "wave" as const, period: 0.4, sines: [{ amplitude: 0.03, phase: 0 }] },
          on: [
            { type: "frame" as const, frame: onBody("arm", "palm"), in: TRIAL_WORLD, move: { x: 0, y: 0, z: 1 } },
          ],
        },
      ],
    };
    withTimed(staging, (timed) => {
      const interval = { start: 0, end: 2 };
      const pieces = [
        {
          body: 0,
          interval,
          holder: -1,
          place: standCurve("place", [0, 0, 0], interval),
          attitude: standCurve("attitude", [0, 0, 0, 1], interval),
          coordinates: [null, null],
          still: new Float64Array(2),
        },
      ];
      const additionIndex: number = timed.staging.statements.findIndex(
        ({ statement }) => statement.type === "addition",
      );
      const relationIndex: number = timed.staging.statements.findIndex(
        ({ address }) => address.path[0] === "rests",
      );
      const opened = openForRaise(
        timed,
        pieces,
        [additionIndex],
        new Set([0]),
        interval,
      );
      assert.equal(
        opened.held.some(({ body, link }) => body === 0 && link === 2),
        false,
      );
      assert.equal(opened.part.statements.includes(relationIndex), true);
    });
  });

  test("a goal on a link targeted by a frame addition still keeps that link in held", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "goal-before-addition",
      end: atMoment("end"),
      bodies: [placeBody("arm", ARM_RIG, {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("half", 1),
        momentAt("end", 2),
        {
          type: "goal" as const,
          id: "stays",
          when: { type: "moment" as const, at: atMoment("half") },
          aim: {
            type: "frame" as const,
            in: TRIAL_WORLD,
            frame: onBody("arm", "palm"),
            hold: OPEN_TURNS,
          },
        },
        {
          type: "addition" as const,
          id: "lifts",
          during: spanOf(atMoment("begin"), atMoment("end")),
          ramp: 0,
          law: {
            type: "keys" as const,
            curve: {
              keys: [
                { at: atMoment("begin"), value: 0 },
                { at: atMoment("half"), value: 1 },
                { at: atMoment("end"), value: 0 },
              ],
            },
          },
          on: [
            { type: "frame" as const, frame: onBody("arm", "palm"), in: TRIAL_WORLD, move: { x: 0, y: 0.02, z: 0 } },
          ],
        },
      ],
    };
    withTimed(staging, (timed) => {
      const interval = { start: 0, end: 2 };
      const pieces = [
        {
          body: 0,
          interval,
          holder: -1,
          place: standCurve("place", [0, 0, 0], interval),
          attitude: standCurve("attitude", [0, 0, 0, 1], interval),
          coordinates: [null, null],
          still: new Float64Array(2),
        },
      ];
      const additionIndex: number = timed.staging.statements.findIndex(
        ({ statement }) => statement.type === "addition",
      );
      const opened = openForRaise(
        timed,
        pieces,
        [additionIndex],
        new Set([0]),
        interval,
      );
      // The goal on palm (link 2) takes precedence over the addition at `half`, so link 2 MUST stay in `held`.
      assert.equal(
        opened.held.some(({ body, link }) => body === 0 && link === 2),
        true,
      );
    });
  });
});
