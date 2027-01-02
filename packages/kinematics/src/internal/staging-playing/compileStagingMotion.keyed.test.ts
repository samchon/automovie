import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { prepareStepInputs } from "../leg-solving/prepareStepInputs";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { compileStagingMotion } from "./compileStagingMotion";

test("a fixed world start carries alternating keyed swings without target, mass or avoidance rounds", () => {
  const left = [0, 20, 10];
  const right = [0, -20, -10];
  const turns = [0, ...left, ...right, ...left, ...right, 0];
  const during = spanOf(atMoment("begin"), atMoment("end"));
  const place = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation });
  const keys = turns.map((turn, i) => ({
    at: atMoment("begin", i / 8),
    values: [
      { of: "left", axis: "turn", value: turn, rate: 0 },
      { of: "right", axis: "turn", value: turn === 0 ? 0 : -turn, rate: 0 },
    ],
  }));
  const box = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const row = createRowRig("pair", ["left", "right"]);
  const rig = {
    ...row,
    materials: box.materials!,
    links: [{ ...box.links[0]!, id: "root" }, ...row.links.slice(1)],
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "strides", end: atMoment("end"),
    bodies: [placeBody("actor", rig, { place: place(2) }, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", (keys.length - 1) / 8),
      baseOf("stride", "actor", during, keys, {
        root: { keys: keys.map(({ at }, i) => ({ at, place: place(i / 8) })) },
      }),
    ],
  };
  function play(input: IAutoMovieStaging, allow: boolean) {
    // Only the ordinary branch prepares inputs for targets, avoidance and masses.
    using plans = vi.spyOn(prepareStepInputs, "forPlay");
    const core = bindPasses();
    const calls = { selected: 0, checked: 0, pose: 0, mass: 0, prepare: 0, clearance: 0 };
    const result = compileStagingMotion({
      staging: input, demand: { report: false }, continues: null,
      rig: () => assert.fail("Inline rigs only."),
      passes: {
        ...core,
        canPlayBase: (stage) => {
          if (!allow || stage.statements.some(({ statement }) => statement.type === "meeting")) return false;
          ++calls.selected;
          return true;
        },
        checkBase: (...args) => { ++calls.checked; return core.checkBase(...args); },
        solvePose: (...args) => { ++calls.pose; return core.solvePose(...args); },
        moveMass: (...args) => { ++calls.mass; return core.moveMass(...args); },
        prepareClearance: (...args) => { ++calls.prepare; return core.prepareClearance(...args); },
        measureClearances: (...args) => { ++calls.clearance; return core.measureClearances(...args); },
      },
    });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    return {
      calls, plans: plans.mock.calls.length,
      motion: result.value.motion, findings: result.value.findings, warnings: result.warnings,
    };
  }
  const fast = play(staging, true);
  const ordinary = play(staging, false);
  assert.equal(fast.plans, 0);
  assert.ok(ordinary.plans > 0);
  assert.equal(fast.calls.selected, 1);
  assert.ok(fast.calls.checked > 0);
  assert.equal(fast.calls.pose, 0);
  assert.equal(fast.calls.mass, 0);
  assert.equal(fast.calls.prepare, 0);
  assert.equal(fast.calls.clearance, 0);
  assert.deepEqual(fast.motion, ordinary.motion);
  assert.deepEqual(fast.findings, ordinary.findings);
  assert.deepEqual(fast.warnings, ordinary.warnings);
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: fast.motion });
  assert.ok(reader.success);
  const requests = turns.flatMap((_, i) => (["left", "right"] as const)
    .map((side) => ({ second: i / 8, side, rates: true })));
  const forward = requests.map((request) => reader.value.read(request));
  assert.deepEqual(reader.value.batch(requests.reverse()), [...forward].reverse());
  for (const [i, turn] of turns.entries()) {
    const body = forward[2 * i + (i === turns.length - 1 ? 0 : 1)]!.bodies[0]!;
    assert.ok(body.type === "present");
    assert.equal(body.frames[0], 2 + i / 8);
    assert.equal(body.values[0], turn);
    assert.equal(body.values[1], turn === 0 ? 0 : -turn);
  }
  const pair = {
    ...staging,
    bodies: [placeBody("north", row, { place: place(2) }), placeBody("south", row, { place: place(-2) })],
    statements: [
      ...staging.statements.slice(0, 2),
      ...["south", "north"].map((body, index) => baseOf(body + "Base", body, during, keys, {
        root: { keys: keys.map(({ at }, i) => ({ at, place: place((index ? 1 : -1) * i / 8) })) },
      })),
    ],
  };
  const separate = play(pair, false);
  const grouped = play(pair, true);
  assert.ok(separate.plans > 0);
  assert.equal(grouped.plans, 0);
  assert.ok(grouped.calls.checked >= 2);
  assert.equal(grouped.calls.checked, separate.calls.checked);
  assert.equal(grouped.calls.mass, 0);
  assert.equal(grouped.calls.pose, 0);
  assert.deepEqual(grouped.motion, separate.motion);
  assert.deepEqual(grouped.findings, separate.findings);
  assert.deepEqual(grouped.warnings, separate.warnings);
  // A rule inside a rig still asks for distances without a staging meeting.
  const guarded: IAutoMovieRig = {
    ...rig,
    links: rig.links.map((link, index) => index === 2 ? {
      ...link,
      solids: [{ kind: "sphere", id: "tip", material: "surface", radius: 0.1, transform: place(1) }],
    } : link),
    relations: [{ type: "apart", id: "ends", a: ["root"], b: ["rightLink"], gap: 0.05, tolerance: 0.001 }],
  };
  const short = pair.statements.map((one) => one.type === "base" && one.body === "south"
    ? { ...one, root: { keys: one.root!.keys.slice(0, -1) } }
    : one);
  for (const north of [row, guarded]) {
    const mixed = {
      ...pair, statements: short,
      bodies: [placeBody("north", north, { place: place(2) }), pair.bodies[1]!],
    };
    const control = play(mixed, false);
    const result = play(mixed, true);
    assert.ok(result.plans > 0);
    if (north === guarded) assert.ok(control.calls.clearance > 0);
    assert.equal(result.calls.clearance, control.calls.clearance);
    assert.equal(result.calls.checked, control.calls.checked);
    assert.deepEqual(result.motion, control.motion);
    assert.deepEqual(result.findings, control.findings);
    assert.deepEqual(result.warnings, control.warnings);
  }
  const constrained = play({
    ...staging,
    bodies: [...staging.bodies, placeBody("barrier", box, { place: place(8) }, true)],
    statements: [...staging.statements, {
      type: "meeting", id: "avoid", during, law: { type: "clear" },
      a: { bodies: ["actor"] }, b: { bodies: ["barrier"] },
    }],
  }, true);
  assert.equal(constrained.calls.selected, 0);
  assert.ok(constrained.calls.clearance > 0);
  assert.ok(constrained.plans > 0);
});

test.each((["world", "moving", "stationary"] as const).flatMap((origin) =>
  [false, true].map((crossing) => ({ origin, crossing })),
))(
  "a complete keyed root retains internal clearance order beside a $origin origin with crossing=$crossing",
  ({ origin, crossing }) => {
    const place = (x: number) => ({ ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } });
    const row = createRowRig("arm", ["hinge"], crossing ? {} : { speed: 3 });
    // Centres on x stay a metre apart. Off the axis the hinge sweeps one ball through the other.
    const centre = (i: number) => crossing ? { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } : place(i);
    const arm: IAutoMovieRig = {
      ...row,
      materials: [{ id: "steel" }],
      links: row.links.map((link, i) => ({
        ...link,
        solids: [{ kind: "sphere", id: "ball" + i, material: "steel", radius: 0.1, transform: centre(i) }],
      })),
      relations: [{ type: "apart", id: "reach", a: ["root"], b: ["hingeLink"], gap: crossing ? 0.1 : 0.9, tolerance: 0.001 }],
    };
    const base = (body: string) => baseOf(body + "Keys", body, spanOf(atMoment("begin"), atMoment("end")),
      ["begin", "end"].map((id, i) => ({
        at: atMoment(id), values: [{ of: "hinge", axis: "turn", value: crossing ? 80 * i - 40 : 8 * i, rate: crossing ? 40 : 3 }],
      })),
      { root: { keys: ["begin", "end"].map((id, i) => ({ at: atMoment(id), place: place(i) })) } },
    );
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "distance", end: atMoment("end"),
      bodies: [
        ...(origin === "stationary" ? [placeBody("support", createBlockRig({
          id: "floor", half: { x: 1, y: 1, z: 1 }, mass: null, sites: [],
        }), {}, true)] : []),
        placeBody("arm", arm, origin === "stationary" ? { in: onBody("support") } : {}),
        ...(origin === "moving" ? [placeBody("other", row, { place: place(5) })] : []),
      ],
      statements: [
        momentAt("begin", 0),
        { type: "instant", id: "end", bounds: [{ after: atMoment("begin"), least: 2, most: 8, prefers: 2 }] },
        base("arm"),
        ...(origin === "moving" ? [base("other")] : []),
      ],
    };
    function play(allow: boolean, metered = false) {
      using plans = vi.spyOn(prepareStepInputs, "forPlay");
      const core = bindPasses();
      const order: unknown[] = [];
      let mass = 0;
      let poses = 0;
      const answer = compileStagingMotion({
        staging, demand: { report: true }, continues: null,
        rig: () => assert.fail("Inline rigs only."),
        passes: {
          ...core,
          canPlayBase: () => allow,
          ...(metered && {
            debit: (resource: string, count?: number) => { order.push(["debit", resource, count]); },
            reserve: (bytes: number) => {
              order.push(["reserve", bytes]);
              return () => { order.push(["release", bytes]); };
            },
          }),
          moveMass: (...args) => { ++mass; return core.moveMass(...args); },
          solvePose: (...args) => { ++poses; return core.solvePose(...args); },
          checkBase: (unit, props) => {
            order.push(["check", unit, props.schedule.seconds]);
            return core.checkBase(unit, props);
          },
          measureClearances: (unit, props) => {
            order.push(["clearance", unit, props.moving, props.later]);
            return core.measureClearances(unit, props);
          },
        },
      });
      const value = answer.value;
      assert.ok(value && value.reportBasis.type === "played");
      const { measured, played } = value.reportBasis;
      assert.ok(measured.some(({ clearance }) => clearance.answer === "below"));
      return {
        plans: plans.mock.calls.length,
        result: {
          order, mass, poses, measured, motion: value.motion, findings: value.findings, warnings: answer.warnings,
          outside: played.movement.outside, masses: played.movement.masses,
          errors: answer.success ? [] : answer.errors, held: played.held, rounds: played.rounds,
          corrections: played.movement.corrections,
        },
      };
    }
    const ordinary = play(false);
    const direct = play(true);
    assert.ok(ordinary.plans > 0);
    assert.equal(ordinary.result.motion.interval.end, crossing ? 2 : 8 / 3);
    if (crossing) assert.equal(ordinary.result.corrections.length, 1);
    assert.equal(ordinary.result.mass, 0);
    assert.equal(ordinary.result.poses, 0);
    assert.deepEqual(ordinary.result.masses, []);
    assert.deepEqual(direct.result, ordinary.result);
    assert.equal(direct.plans, 0);
    assert.deepEqual(play(true, true), play(false, true));
  },
);
