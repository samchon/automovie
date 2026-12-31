import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import { acceptStaged } from "../test/acceptStaged";
import { layBase } from "../root-carrying/layBase";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { layWays } from "../way-playing/layWays";
import { indexPairs } from "./indexPairs";
import { isGoalMet } from "./isGoalMet";
import { prepareContactReserve } from "./prepareContactReserve";
import { solidsAt } from "./solidsAt";
import { solveSecond } from "./solveSecond";
import { withoutBlows } from "./withoutBlows";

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
  test.each([8, 16])("one jaw solve does not ask clearance to rediscover %i inactive rows", (count) => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "shared-rows", end: atMoment("end"), clearance: null,
      bodies: [placeBody("vice", VICE, {}, true), placeBody("block", BLOCK, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("close", 1), momentAt("end", 2),
        {
          type: "meeting", id: "solid", during: spanOf(atMoment("start"), atMoment("close")),
          a: { bodies: ["vice"] }, b: { bodies: ["block"] }, law: { type: "solid", depth: 0 },
        },
        {
          type: "goal", id: "left", when: { type: "moment", at: atMoment("close") },
          by: [{ body: "vice", of: "left" }],
          aim: { type: "measure", within: { most: 0 }, tolerance: 0.00002,
            measure: { type: "clearance", a: { bodies: ["block"] },
              b: { bodies: ["vice"], only: [{ body: "vice", part: "leftJaw" }] } } },
        },
        ...Array.from({ length: count }, (_, number) => momentAt("unused" + number, 0)),
      ],
    });
    let preparing = false;
    let classified = 0;
    let inside = false;
    let visits = 0;
    const statements = timed.staging.statements.map((one, number) => number < 5 ? one : {
      ...one,
      get statement() {
        if (preparing) ++classified;
        if (inside) ++visits;
        return one.statement;
      },
    });
    const watched = { ...timed, staging: { ...timed.staging, statements } };
    const { pieces } = acceptStaged(layBase(watched));
    preparing = true;
    const read = solidsAt(watched, pieces, []);
    preparing = false;
    // In unindexed input every row could add another meeting. Classify
    // each once before requesting either side of the closing pose.
    assert.equal(classified, count);
    const sides: string[] = [];
    const selected: (number | null)[][] = [];
    const solved = acceptStaged(solveSecond(watched, {
      unit: "jaw", second: 1, pieces, stated: () => false, solved: [],
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      solids(...args) {
        sides.push(args[1]);
        inside = true;
        try {
          const result = read(...args);
          selected.push(result?.solids.pairs.map(({ statement }) => statement) ?? []);
          return result;
        } finally {
          inside = false;
        }
      },
    }));
    assert.deepEqual(sides, ["right", "left"]);
    assert.ok(selected[0]!.includes(4) && !selected[0]!.includes(3));
    assert.ok(selected[1]!.includes(4) && selected[1]!.includes(3));
    assert.ok(Math.abs(solved.pose.bodies.find(({ body }) => body === 0)!.values[0]! - 0.02) < 0.0001);
    assert.equal(visits, 0);
  });

  test("a proximal slide leaves its distal pad at contact when both close on the same block", () => {
    // The second slide is carried by the first and can only move inward.
    // Its pad projects 20 mm past the first, so it stops that slide at 40 mm.
    const hand: IAutoMovieRig = {
      ...VICE,
      joints: [VICE.joints![0]!, {
        ...VICE.joints![1]!, parent: "leftJaw",
        motion: { type: "axes", axes: [{
          id: "along", motion: "slide", direction: { x: -1, y: 0, z: 0 },
          range: { least: 0, most: 0.01 }, rest: 0,
        }] },
      }],
    };
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "carried-pad", end: atMoment("end"),
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      bodies: [placeBody("hand", hand, {}, true), placeBody("block", BLOCK, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("close", 1), momentAt("end", 2),
        {
          type: "meeting", id: "solid", during: spanOf(atMoment("start")),
          a: { bodies: ["hand"] }, b: { bodies: ["block"] },
          law: { type: "solid", depth: 0, moves: "a" },
        },
        ...["left", "right"].map((of) => ({
          type: "goal" as const, id: of, when: { type: "moment" as const, at: atMoment("close") },
          by: [{ body: "hand", of }],
          aim: {
            type: "measure" as const, within: { most: 0 }, tolerance: 0.00002,
            measure: { type: "clearance" as const, a: { bodies: ["block"] },
              b: { bodies: ["hand"], only: [{ body: "hand", part: of + "Jaw" }] } },
          },
        })),
      ],
    });
    const base = acceptStaged(layBase(timed));
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
    const read = solidsAt(timed, base.pieces, []);
    for (const side of ["left", "right"] as const) {
      const { solids } = read(1, side, open)!;
      const index = indexPairs(solids.pairs);
      const at = (second: number) => prepareContactReserve({
        staging: timed.staging, seconds: timed.schedule.seconds, second, side,
      }, solids, index);
      assert.equal(at(0.999), undefined);
      assert.equal(at(1.001), undefined);
      const reserve = at(1);
      assert.ok(reserve);
      const kept = solids.pairs.filter((entry) => entry.statement === 3);
      assert.equal(kept.length, 2);
      for (const entry of kept) {
        const own = new Set([4, 5]);
        assert.equal(reserve(entry, own), entry);
        const scoped = reserve(entry, new Set([4]));
        assert.equal(scoped.pair, entry.pair);
        if (entry.pair.a === 2 || entry.pair.b === 2) {
          assert.ok(scoped.contactReserve! > 0 && scoped.contactReserve! < 0.00002);
          assert.equal(reserve({ ...entry, pair: { ...entry.pair, gap: 0.001 } }, new Set()).contactReserve, undefined);
        } else assert.equal(scoped, entry);
        assert.equal(entry.contactReserve, undefined);
      }
    }
    const solved = acceptStaged(solveSecond(timed, {
      unit: "carried-pad", second: 1, pieces: base.pieces, open,
      stated: () => false, solved: [],
    }));
    const [proximal, distal] = solved.pose.bodies.find(({ body }) => body === 0)!.values;
    assert.ok(proximal! >= 0.04 && proximal! <= 0.04002, JSON.stringify({ proximal, distal }));
    assert.ok(distal! >= 0 && distal! <= 0.00002);
    assert.ok(proximal! - distal! >= 0.04);
  });

  test("a selected ball needs one enclosing volume and clearance has the opposite sign", () => {
    const ball = (id: string, radius: number, x: number) => ({
      kind: "sphere" as const, id, material: "wood", radius,
      transform: { position: { x, y: 0, z: 0 }, rotation: STILL },
    });
    const rig = (id: string, ...solids: ReturnType<typeof ball>[]): IAutoMovieRig => ({
      ...BLOCK, id, links: [{ id: "root", mass: null, solids }],
    });
    const group = { bodies: ["ball"], only: [{ body: "ball", part: "chosen" }] };
    const volume = { bodies: ["far", "near"] };
    const timed = timeStaging({
      ...TRIAL_SETTING, clearance: null, id: "containers", end: atMoment("end"),
      bodies: [
        placeBody("ball", rig("ball", ball("chosen", 0.1, 0.05), ball("other", 0.1, 2))),
        placeBody("far", rig("far", ball("wall", 0.3, 4)), {}, true),
        placeBody("near", rig("near", ball("wall", 0.3, 0)), {}, true),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        {
          type: "goal", id: "fits", when: { type: "moment", at: atMoment("end") },
          aim: { type: "measure", measure: { type: "inside", group, volume }, within: { least: 0 } },
        },
        {
          type: "goal", id: "outside", when: { type: "moment", at: atMoment("end") },
          aim: { type: "measure", measure: { type: "clearance", a: group, b: volume }, within: { least: 0 } },
        },
      ],
    });
    const { pieces } = acceptStaged(layBase(timed));
    const at = solidsAt(timed, pieces, []);
    const open = [{ body: 0, root: true, coordinates: new Int32Array() }];
    const kinds = at(1, "left", open)!.solids.pairs.map(({ pair }) => pair.type);
    assert.ok(kinds.includes("inside") && kinds.includes("apart"));
    const pose = acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, pieces, bodies: [0, 1, 2], second: 1, side: "left",
    }));
    for (const x of [0, 1, 0]) {
      const current = { bodies: pose.bodies.map((one) => one.body !== 0 ? one : {
        ...one, root: { ...one.root, position: { x, y: 0, z: 0 } },
      }) };
      assert.equal(isGoalMet(timed, pieces, 2, current, 1), x === 0);
      assert.equal(isGoalMet(timed, pieces, 3, current, 1), x === 1);
    }
  });

  test("a solid in the way of a world strike stops it on the way without steering its target", (): void => {
    const aim = goalOnPlace("aim", atMoment("hit"), onBody("vice", "leftJaw"), { ...ORIGIN, x: 0.1 });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "stop", end: atMoment("end"),
      bodies: [
        placeBody("vice", VICE, {}, true),
        placeBody("block", BLOCK, { place: { position: { ...ORIGIN, x: 0.12 }, rotation: STILL } }, true),
      ],
      statements: [
        momentAt("begin", 0), momentAt("hit", 1), momentAt("end", 2),
        { type: "meeting", id: "solid", during: spanOf(atMoment("begin")),
          a: { bodies: ["vice"] }, b: { bodies: ["block"] }, law: { type: "solid" } },
        aim,
      ],
    };
    const timed = timeStaging(staging);
    const base = layBase(timed);
    assert.ok(base.success);
    let selections = 0;
    const statements = timed.staging.statements.map((entry, index) => index !== 4 ? entry : {
      ...entry,
      frames: new Proxy(entry.frames, {
        get(frames, key) {
          if (key === "1") ++selections;
          return Reflect.get(frames, key);
        },
      }),
    });
    const input = { ...timed, staging: { ...timed.staging, statements } };
    const read = solidsAt(input, base.value.pieces, []);
    const pairs = (second: number) => read(second, "left", [
      { body: 0, root: false, coordinates: Int32Array.of(0, 1) },
    ])?.solids.pairs.map(({ pair }) => [pair.a, pair.b]) ?? [];
    const before = pairs(0.5);
    assert.ok(before.some(([a, b]) => a === 1 && b === 3));
    assert.equal(selections, 0);
    assert.deepEqual(pairs(1), before.filter(([a, b]) => a !== 1 || b !== 3));
    const first = selections;
    assert.ok(first > 0);
    assert.deepEqual(pairs(1), before.filter(([a, b]) => a !== 1 || b !== 3));
    assert.deepEqual(pairs(1.5), before);
    assert.equal(selections, first);
    const gap = {
      a: { body: 0, link: 1 }, b: { body: 1, link: 0 }, statement: 3,
      interval: { start: 1, end: 1 }, gap: 0.01, found: 1, yields: 0,
    };
    const held = solidsAt(input, base.value.pieces, [gap])(
      1, "left", [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    );
    assert.ok(held?.solids.pairs.some(({ pair }) => pair.a === 1 && pair.b === 3 && pair.gap === gap.gap));
    assert.equal(selections, 2 * first);

    assert.ok(aim.aim.type === "frame");
    for (const axis of ["x", "y", "z"] as const) {
      const partial = timeStaging({
        ...staging,
        statements: [
          ...staging.statements.slice(0, -1),
          { ...aim, aim: { ...aim.aim, hold: { ...aim.aim.hold, [axis]: { type: "open" } } } },
        ],
      });
      const laid = layBase(partial);
      assert.ok(laid.success);
      const at = solidsAt(partial, laid.value.pieces, []);
      for (const side of ["left", "right"] as const) {
        const partialPose = at(1, side, [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }]);
        assert.deepEqual(partialPose?.solids.pairs.map(({ pair }) => [pair.a, pair.b]), before, axis);
      }
    }
  });

  test("a pair that a goal keeps apart behind its touch is left to that goal, and any other pair stays", (): void => {
    // The jaw stands 1 cm before the block and before the post. The goal lasts from 1 s to 2 s.
    const steady = (id: string, rig: IAutoMovieRig, x: number) => placeBody(id, rig, { place: { position: { x, y: 0, z: 0 }, rotation: STILL } }, true);
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "kept", clearance: { margin: 0.05 }, end: atMoment("end"),
      bodies: [steady("vice", VICE, 0), steady("block", BLOCK, 0.13), steady("post", { ...BLOCK, id: "post" }, -0.13)],
      statements: [
        momentAt("begin", 0), momentAt("touched", 1), momentAt("back", 2), momentAt("end", 3),
        { type: "meeting", id: "solid", during: spanOf(atMoment("begin")), a: { bodies: ["vice"] }, b: { bodies: ["block", "post"] }, law: { type: "solid" } },
        {
          type: "goal", id: "outside", when: spanOf(atMoment("touched"), atMoment("back")),
          aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "vice", of: "left" } }, within: { least: 0 } },
        },
      ],
    });
    const [meeting, outside] = [4, 5];
    const frame = (body: number, link: number) => ({ type: "fixed" as const, body, link, site: -1, transform: { position: ORIGIN, rotation: STILL } });
    const base = layBase(timed);
    assert.ok(base.success);
    const pairsAt = (touches: ITimed["touches"], second: number): readonly string[] => {
      const found = solidsAt({ ...timed, ...(touches === undefined ? {} : { touches }) }, base.value.pieces, [])(
        second, "right", [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      );
      return (found?.solids.pairs ?? []).map(({ pair: { a, b } }) => [a, b].sort((one, other) => one - other).join("-")).sort();
    };
    // The vice has the links 0 to 2, the block 3 and the post 4.
    const all: readonly string[] = pairsAt(undefined, 1.5);
    assert.ok(all.includes("1-3") && all.includes("2-4"), all.join(" "));
    const touches: ITimed["touches"] = [{ meeting, relation: -1, outside, second: 1, a: frame(0, 1), b: frame(1, 0) }];
    for (const [second, isLeft] of [[0.5, false], [1, true], [1.5, true], [2, true], [2.5, false]] as const)
      assert.deepEqual(pairsAt(touches, second), isLeft ? all.filter((one) => one !== "1-3") : all, `at ${second} s`);
  });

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
    const base = layBase(timed.value);
    assert.ok(base.success);
    // Move the block beyond the broad phase. A request for clearance must still
    // retain its existing solid law, including the explicitly permitted depth.
    const pieces = base.value.pieces.map((one) => one.body === 1
      ? { ...one, place: standCurve("place", [0.5, 0, 0], one.interval) }
      : one);
    const at = solidsAt(timed.value, pieces, []);
    const active = at(1, "right", [{ body: 0, root: false, coordinates: Int32Array.of(0) }]);
    const law = active?.solids.pairs.find(({ statement }) =>
      statement !== null && timed.value.staging.statements[statement]!.statement.type === "meeting",
    );
    assert.equal(law?.pair.gap, -0.001);
    const closed = solveSecond(timed.value, {
      unit: "closing-vice", second: 1, pieces: base.value.pieces,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      stated: () => false, solved: [],
    });
    assert.ok(closed.success, JSON.stringify(closed));
    const jaw: number = closed.value.pose.bodies.find(({ body }) => body === 0)!.values[0]!;
    assert.ok(Math.abs(jaw - 0.02) <= 0.0021, `closed=${jaw}`);
  });

  test.each([
    // Something else places a block that is held whole, so no goal turns it. One that may turn is left out by name.
    { holds: "whole", hold: {}, limit: {} },
    { holds: "by its middle", hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, limit: { roots: [] } },
  ] as const)("a jaw that alone gives way goes out of a block that is held $holds, and the block stays", ({ holds, hold, limit }): void => {
    const level = (y: number) => ({ place: { position: { x: 0, y, z: 0 }, rotation: STILL } });
    const entered: Set<number> = new Set();
    // The jaw stands above the middle of the block and 5 mm in it, so a turn of the block would let it out as well.
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: `gives-way-${holds}`, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, end: atMoment("end"),
      bodies: [
        placeBody("vice", VICE, { ...level(0.06), values: [{ of: "left", value: 0.015 }] }, true),
        placeBody("block", BLOCK, level(0)),
      ],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        {
          type: "relation", id: "held", during: spanOf(atMoment("begin")), meet: "frames", lead: 1, hold,
          a: { type: "world" }, b: { type: "body", body: "block", frame: "box" },
        },
        {
          type: "meeting", id: "solid", during: spanOf(atMoment("begin")),
          a: { bodies: ["vice"], only: [{ body: "vice", part: "leftJaw" }] }, b: { bodies: ["block"] }, law: { type: "solid", depth: 0, moves: "a" },
        },
        {
          type: "goal", id: "closes", when: spanOf(atMoment("begin")), by: [{ body: "vice", of: "left" }], ...limit,
          aim: {
            type: "measure", within: { most: 0 },
            measure: { type: "clearance", a: { bodies: ["vice"], only: [{ body: "vice", part: "leftJaw" }] }, b: { bodies: ["block"] } },
          },
        },
      ],
    });
    const base = layBase(timed);
    assert.ok(base.success, JSON.stringify(base));
    const solved = solveSecond({
      ...timed,
      passes: {
        ...timed.passes,
        solvePose: (unit, asked) => {
          if (asked.solids !== null && asked.solids.pairs.length > 0) for (const { body } of asked.part.unknowns) entered.add(body);
          return timed.passes.solvePose(unit, asked);
        },
      },
    }, {
      unit: "gives-way", second: 1, pieces: base.value.pieces, stated: () => false, solved: [],
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }, { body: 1, root: true, coordinates: new Int32Array(0) }],
    });
    assert.ok(solved.success, JSON.stringify(solved));
    const [vice, block] = [0, 1].map((body) => solved.value.pose.bodies.find((one) => one.body === body)!);
    assert.ok(Math.abs(vice!.values[0]! - 0.02) <= 0.0011, `the jaw at ${vice!.values[0]}`);
    assert.ok(Math.abs(block!.root.rotation.w) >= 1 - 1e-9, `the block turned to ${JSON.stringify(block!.root)}`);
    assert.deepEqual([...entered], [0], "only the jaw is asked to give way");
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

  test("carried coupling keeps unrelated limbs of the bearer in separate solvePose parts", (): void => {
    const twoLimbBearer: IAutoMovieRig = {
      type: "rig",
      id: "two-limb-bearer",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "leftArm",
          mass: { mass: 0.5, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN },
          solids: [],
        },
        {
          id: "rightArm",
          mass: { mass: 0.5, centre: ORIGIN, moments: { x: 1e-3, y: 1e-3, z: 1e-3 }, products: ORIGIN },
          solids: [],
        },
      ],
      joints: [
        {
          id: "leftSlide",
          parent: "base",
          child: "leftArm",
          frame: { position: { x: -1, y: 0, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "y", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -0.5, most: 0.5 }, rest: 0 },
            ],
          },
        },
        {
          id: "rightSlide",
          parent: "base",
          child: "rightArm",
          frame: { position: { x: 0.05, y: 0, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [
              { id: "y", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -0.5, most: 0.5 }, rest: 0.11 },
            ],
          },
        },
      ],
      sites: [
        { id: "leftTip", on: { type: "link", id: "leftArm", frame: { position: ORIGIN, rotation: STILL } }, surface: { type: "point" } },
        { id: "rightTip", on: { type: "link", id: "rightArm", frame: { position: ORIGIN, rotation: STILL } }, surface: { type: "point" } },
      ],
    };
    const payloadRig: IAutoMovieRig = {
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
      id: "carried-minimal-chain",
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: { margin },
      end: { type: "instant", id: "end" },
      bodies: [
        {
          id: "bearer",
          rig: twoLimbBearer,
          fixed: true,
          start: {
            in: { type: "world" },
            place: { position: ORIGIN, rotation: STILL },
            values: [
              { of: "leftSlide", axis: "y", value: 0 },
              { of: "rightSlide", axis: "y", value: 0.11 },
            ],
          },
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
          a: { type: "body", body: "bearer", frame: "rightTip" },
          b: { type: "body", body: "payload", frame: "attach" },
          meet: "frames",
          lead: 1,
        },
        {
          type: "goal",
          id: "leftGoal",
          when: { type: "moment", at: { type: "instant", id: "end" } },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "bearer", of: "leftSlide", axis: "y" } },
            within: { least: 0.25, most: 0.25 },
            tolerance: 0.001,
          },
        },
      ],
    };

    const basePasses = bindPasses();
    const solvedParts: (readonly { readonly body: number; readonly root: boolean; readonly coordinates: readonly number[] }[])[] = [];
    const spyPasses = {
      ...basePasses,
      solvePose: (
        unit: string,
        asked: Parameters<typeof basePasses.solvePose>[1],
      ) => {
        solvedParts.push(
          asked.part.unknowns.map((u) => ({
            body: u.body,
            root: u.root,
            coordinates: Array.from(u.coordinates),
          })),
        );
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
    const base = layBase(timed.value);
    assert.ok(base.success, JSON.stringify(base));
    const knot = solveSecond(timed.value, {
      unit: "carried-minimal-chain",
      second: 1,
      pieces: base.value.pieces,
      open: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      stated: () => false,
      solved: [],
    });
    assert.ok(knot.success, JSON.stringify(knot));

    // Left arm (coord 0) and right arm + carried payload (coord 1 + body 1) must be solved in separate parts.
    assert.equal(solvedParts.length, 2, `expected 2 independent parts, got ${JSON.stringify(solvedParts)}`);
    const payloadPart = solvedParts.find((part) => part.some((u) => u.body === 1));
    const leftArmPart = solvedParts.find((part) => part.some((u) => u.body === 0 && u.coordinates.includes(0)));
    assert.ok(payloadPart !== undefined, "payload part must exist");
    assert.ok(leftArmPart !== undefined, "left arm part must exist");
    assert.notEqual(payloadPart, leftArmPart, "unrelated left arm must not be merged into carried payload part");
    assert.deepEqual(
      payloadPart.find((u) => u.body === 0)?.coordinates,
      [1],
      "only the carrying chain coordinate (rightSlide = 1) may be coupled with payload",
    );
    assert.deepEqual(leftArmPart, [{ body: 0, root: false, coordinates: [0] }]);

    // Both left arm goal and carried payload clearance must be satisfied.
    const bearerPose = knot.value.pose.bodies.find(({ body }) => body === 0)!;
    const payloadPos = knot.value.pose.bodies.find(({ body }) => body === 1)!.root.position;
    assert.ok(Math.abs(bearerPose.values[0]! - 0.25) <= 0.002, `leftSlide=${bearerPose.values[0]}`);
    const dx: number = Math.max(0, Math.abs(payloadPos.x - 0.16) - 0.1);
    const dy: number = Math.max(0, Math.abs(payloadPos.y - 0) - 0.1);
    const dz: number = Math.max(0, Math.abs(payloadPos.z - 0) - 0.1);
    const minGap: number = margin - 0.002;
    assert.ok(dx * dx + dy * dy + dz * dz >= minGap * minGap, `payload clearance violated at ${JSON.stringify(payloadPos)}`);
  });

  test("far global clearance obstacle does not force carried payload out of order.carried", (): void => {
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
    const payloadRig: IAutoMovieRig = {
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
    const groundRig: IAutoMovieRig = {
      type: "rig",
      id: "ground",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "floor",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "slab",
              material: "steel",
              halfExtents: { x: 20, y: 0.5, z: 20 },
              transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: STILL },
            },
          ],
        },
      ],
    };
    const staging: IAutoMovieStaging = {
      type: "staging",
      id: "carried-far-ground",
      tolerance: { distance: 0.005, angle: 1, time: 0.001 },
      gravity: { x: 0, y: 0, z: 0 },
      clearance: { margin: 0.01 },
      end: { type: "instant", id: "end" },
      bodies: [
        {
          id: "carrier",
          rig: carrierRig,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 2, z: 0 }, rotation: STILL } },
        },
        {
          id: "payload",
          rig: payloadRig,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 2, z: 0 }, rotation: STILL } },
        },
        {
          id: "ground",
          rig: groundRig,
          fixed: true,
          start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } },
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
        {
          type: "goal",
          id: "moveCarrier",
          when: { type: "moment", at: { type: "instant", id: "end" } },
          aim: {
            type: "frame",
            frame: { type: "body", body: "carrier", frame: "mount" },
            in: { type: "world" },
            hold: {
              x: { type: "held", value: 0.2 },
              y: { type: "held", value: 2 },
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
    let payloadEnteredSolvePose: boolean = false;
    const spyPasses = {
      ...basePasses,
      solvePose: (
        unit: string,
        asked: Parameters<typeof basePasses.solvePose>[1],
      ) => {
        if (asked.part.unknowns.some((u) => u.body === 1))
          payloadEnteredSolvePose = true;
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
    const base = layBase(timed.value);
    assert.ok(base.success, JSON.stringify(base));
    const knot = solveSecond(timed.value, {
      unit: "carried-far-ground",
      second: 1,
      pieces: base.value.pieces,
      open: [{ body: 0, root: true, coordinates: new Int32Array(0) }],
      stated: () => false,
      solved: [],
    });
    assert.ok(knot.success, JSON.stringify(knot));
    assert.equal(payloadEnteredSolvePose, false, "payload 2 m above ground must remain reduced in order.carried");
    // A blow between the carrier and ground must not discard the payload's
    // candidate place when solving the incoming side.
    const read = solidsAt(timed.value, base.value.pieces, []);
    const incoming = withoutBlows(read, [[0, 2]]);
    const open = [{ body: 1, root: true, coordinates: new Int32Array(0) }];
    const alternate = new Set([1]);
    const payloadPairs = (solids: ReturnType<typeof read>) =>
      solids?.solids.pairs.filter(({ pair }) =>
        pair.a === solids.first[1] && pair.b === solids.first[2] ||
        pair.b === solids.first[1] && pair.a === solids.first[2],
      ) ?? [];
    const after = payloadPairs(read(1, "right", open, alternate));
    assert.ok(after.length > 0);
    assert.deepEqual(payloadPairs(incoming(1, "left", open, alternate)), after);
    assert.deepEqual(payloadPairs(incoming(1, "left", open)), []);
    const against = (x: number) => {
      // Turn the slab onto its edge. Its local Y axis now points along
      // world X, while the payload remains at its original height.
      const moved = base.value.pieces.map((piece) => piece.body !== 2 ? piece : {
        ...piece,
        place: standCurve("place", [x, 0, 0], piece.interval),
        attitude: standCurve("attitude", [0, 0, Math.SQRT1_2, Math.SQRT1_2], piece.interval),
      });
      return payloadPairs(solidsAt(timed.value, moved, [])(1, "left", open));
    };
    assert.deepEqual(against(2), []);
    assert.deepEqual(against(0), after);
    const payloadPos = knot.value.pose.bodies.find(({ body }) => body === 1)!.root.position;
    assert.ok(Math.abs(payloadPos.x - 0.2) <= 0.005, `payload.x=${payloadPos.x}`);
    assert.ok(Math.abs(payloadPos.y - 2) <= 0.005, `payload.y=${payloadPos.y}`);
  });

  test("descendant finger closing on a carried ball stays in order.carried while an external obstacle still couples it", (): void => {
    const carrierRig: IAutoMovieRig = {
      type: "rig",
      id: "hand-carrier",
      materials: [{ id: "skin", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "arm", mass: null, solids: [] },
        { id: "hand", mass: null, solids: [] },
        {
          id: "finger",
          mass: null,
          solids: [
            {
              kind: "sphere",
              id: "pad",
              material: "skin",
              radius: 0.01,
              transform: { position: { x: 0.07, y: 0, z: 0 }, rotation: STILL },
            },
          ],
        },
      ],
      joints: [
        {
          id: "arm",
          parent: "base",
          child: "arm",
          frame: { position: ORIGIN, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
          },
        },
        {
          id: "hand",
          parent: "arm",
          child: "hand",
          frame: { position: { x: 0.2, y: 0, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0 }],
          },
        },
        {
          id: "finger",
          parent: "hand",
          child: "finger",
          frame: { position: { x: 0.05, y: 0, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 90 }, rest: 0 }],
          },
        },
      ],
      sites: [
        {
          id: "palm",
          on: { type: "link", id: "hand", frame: { position: { x: 0.05, y: 0.04, z: 0 }, rotation: STILL } },
          surface: { type: "point" },
        },
      ],
    };
    const ballRig: IAutoMovieRig = {
      type: "rig",
      id: "ball",
      materials: [{ id: "hide", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "ball",
          mass: null,
          solids: [
            {
              kind: "sphere",
              id: "hull",
              material: "hide",
              radius: 0.04,
              transform: { position: ORIGIN, rotation: STILL },
            },
          ],
        },
      ],
      sites: [{ id: "middle", on: { type: "link", id: "ball", frame: { position: ORIGIN, rotation: STILL } }, surface: { type: "point" } }],
    };
    const wallRig: IAutoMovieRig = {
      type: "rig",
      id: "wall",
      materials: [{ id: "hide", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "wall",
          mass: null,
          solids: [
            {
              kind: "box",
              id: "block",
              material: "hide",
              halfExtents: { x: 0.05, y: 0.2, z: 0.2 },
              transform: { position: ORIGIN, rotation: STILL },
            },
          ],
        },
      ],
    };

    const runCase = (withExternalObstacle: boolean) => {
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: withExternalObstacle ? "carried-finger-plus-wall" : "carried-finger-only",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [
          { id: "carrier", rig: carrierRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
          { id: "ball", rig: ballRig, start: { in: { type: "world" }, place: { position: { x: 0.25, y: 0.04, z: 0 }, rotation: STILL } } },
          ...(withExternalObstacle
            ? [{ id: "wall", rig: wallRig, fixed: true, start: { in: { type: "world" as const }, place: { position: { x: 0.35, y: 0.04, z: 0 }, rotation: STILL } } }]
            : []),
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          {
            type: "relation",
            id: "holds",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            a: { type: "body", body: "ball", frame: "middle" },
            b: { type: "body", body: "carrier", frame: "palm" },
            meet: "frames",
            lead: 0,
          },
          {
            type: "meeting",
            id: "solid",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            a: { bodies: ["carrier"], only: [{ body: "carrier", part: "finger" }] },
            b: { bodies: ["ball"] },
            law: { type: "solid", depth: 0 },
          },
          ...(withExternalObstacle
            ? [{
                type: "meeting" as const,
                id: "wallSolid",
                during: { type: "interval" as const, from: { type: "instant" as const, id: "start" }, to: { type: "instant" as const, id: "end" } },
                a: { bodies: ["ball"] },
                b: { bodies: ["wall"] },
                law: { type: "solid" as const, depth: 0 },
              }]
            : []),
          {
            type: "goal",
            id: "closes",
            when: { type: "moment", at: { type: "instant", id: "end" } },
            by: [{ body: "carrier", of: "finger", axis: "flexion" }],
            aim: {
              type: "measure",
              measure: {
                type: "clearance",
                a: { bodies: ["carrier"], only: [{ body: "carrier", part: "finger" }] },
                b: { bodies: ["ball"] },
              },
              within: { most: 0 },
              tolerance: 0.001,
            },
          },
        ],
      };

      const basePasses = bindPasses();
      let ballEnteredSolvePose: boolean = false;
      let armEnteredSolvePose: boolean = false;
      const spyPasses = {
        ...basePasses,
        solvePose: (
          unit: string,
          asked: Parameters<typeof basePasses.solvePose>[1],
        ) => {
          if (asked.part.unknowns.some((u) => u.body === 1))
            ballEnteredSolvePose = true;
          const carrierUnknown = asked.part.unknowns.find((u) => u.body === 0);
          if (carrierUnknown && (carrierUnknown.coordinates.includes(0) || carrierUnknown.coordinates.includes(1)))
            armEnteredSolvePose = true;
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
      const base = layBase(timed.value);
      assert.ok(base.success, JSON.stringify(base));
      const knot = solveSecond(timed.value, {
        unit: staging.id,
        second: 1,
        pieces: base.value.pieces,
        open: [{ body: 0, root: false, coordinates: Int32Array.from([0, 1, 2]) }],
        stated: () => false,
        solved: [],
      });
      assert.ok(knot.success, JSON.stringify(knot));
      return { knot: knot.value, ballEnteredSolvePose, armEnteredSolvePose };
    };

    const fingerOnly = runCase(false);
    assert.equal(fingerOnly.ballEnteredSolvePose, false, "ball carried on hand must stay reduced in order.carried for descendant finger closing");
    assert.equal(fingerOnly.armEnteredSolvePose, false, "arm/hand ancestors must not couple into descendant finger closing");
    const carrierPose = fingerOnly.knot.pose.bodies.find(({ body }) => body === 0)!;
    assert.equal(carrierPose.values[0], 0, "arm joint must stay still");
    assert.equal(carrierPose.values[1], 0, "hand joint must stay still");
    assert.ok(carrierPose.values[2]! > 10, `finger must close toward the ball (got ${carrierPose.values[2]})`);

    const withWall = runCase(true);
    assert.equal(withWall.ballEnteredSolvePose, true, "external wall solid meeting must still couple carried ball into solvePose");
  });
});
