import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { firstWay } from "../leg-solving/firstWay";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { needsTime } from "../schedule-setting/needsTime";
import { leadTargets } from "../target-solving/leadTargets";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { askBefore } from "./askBefore";

/** An arm on a carriage that sets off under a tip which stays, with a lid that turns by 60 degrees in 2 s. */
function settle(speeds: Readonly<Record<string, number>>) {
  const arm: IAutoMovieRig = createReachRig("carriage", ["y", "y"], 0.5, 45);
  const rig: IAutoMovieRig = {
    ...arm,
    links: [...arm.links, { id: "lidLink", mass: null, solids: [] }],
    joints: [
      ...arm.joints!,
      {
        id: "lid", parent: "root", child: "lidLink", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] },
      } as const,
    ].map((joint) => (joint.motion.type !== "axes" ? joint : {
      ...joint,
      motion: { ...joint.motion, axes: joint.motion.axes.map((one) => ({ ...one, ...(speeds[joint.id] === undefined ? {} : { speed: speeds[joint.id] }) })) },
    })),
  };
  const during = spanOf(atMoment("start"), atMoment("end"));
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "lid", end: atMoment("end"), tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.0005 },
    bodies: [placeBody("carriage", rig, {
      place: TRIAL_ORIGIN,
      values: [{ of: "h0", axis: "turn", value: -45.573 }, { of: "h1", axis: "turn", value: 91.146 }],
    })],
    statements: [
      momentAt("start", 0), momentAt("off", 1.25), momentAt("end", 2),
      baseOf("drives", "carriage", during, [], {
        root: { in: TRIAL_WORLD, keys: ([["start", 0], ["off", 0], ["end", 0.3]] as const).map(([at, x]) => ({ at: atMoment(at), place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } })) },
      }),
      {
        type: "goal", id: "stays", when: during,
        aim: {
          type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.7 }), frame: onBody("carriage", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
      },
      goalOnValue({ id: "opens", at: atMoment("end"), body: "carriage", of: "lid", axis: "turn", value: 60, spread: 0 }),
    ],
  });
  const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
  const led = leadTargets(timed, first, 0);
  let solves: number = 0;
  const observed = {
    ...led.timed, passes: {
      ...led.timed.passes,
      solvePose: ((unit, props) => {
        ++solves;
        return led.timed.passes.solvePose(unit, props);
      }) as typeof timed.passes.solvePose,
    },
  };
  const asks: { readonly when: string; readonly parts: readonly string[]; readonly solves: number }[] = [];
  const settled = acceptStaged(settleStep(observed, led.movement, led.movement, 0, led.targets, (violations, when = "behind") => {
    const short = violations.filter(needsTime);
    if (short.length === 0) return { next: null, rounds: [] };
    asks.push({ when, parts: [...new Set(short.map(({ of }) => (of.type === "limit" ? of.part : "")))], solves });
    return {
      next: { type: "again", timed: observed, state: { durations: [], limits: new Map(), wanted: [], counts: new Map() } },
      rounds: [],
    };
  }));
  return { settled, asks, solves: () => solves };
}

test("time that no correction would save is asked for before anything is corrected", (): void => {
  const slow = settle({ lid: 10 });
  assert.equal(slow.settled.type, "again");
  assert.deepEqual(slow.asks.map(({ when, solves }) => [when, solves]), [["before", 0]]);
  assert.equal(slow.solves(), 0);
  assert.ok(slow.asks[0]!.parts.every((part) => part.startsWith("lid")), JSON.stringify(slow.asks));

  // The same step has something to correct, which waits for nothing when the lid may turn as fast as it does.
  const free = settle({});
  assert.equal(free.settled.type, "settled");
  assert.deepEqual(free.asks, []);
  assert.ok(free.solves() > 0);
});

test("a joint that the corrections move asks behind them", (): void => {
  const slow = settle({ h0: 1 });
  assert.equal(slow.settled.type, "again");
  assert.deepEqual(slow.asks.map(({ when }) => when), ["behind"]);
  assert.ok(slow.asks[0]!.solves > 0);
});

test("only a limit that every way passes and whose joint gets no other pose is asked before", (): void => {
  const passed = (body: number, certain: number) => ({
    of: { type: "limit" as const, body: "arm", part: "h", field: "speed" as const, limit: { value: 10, unit: "deg/s" as const } },
    statement: -1, bodies: Int32Array.of(body), interval: { start: 0, end: 1 }, worst: 0.5,
    remains: { value: 5, unit: "deg/s" as const }, certain,
  });
  const violations = [passed(0, 5), passed(0, 5), passed(0, 0), passed(1, 5)];
  const timing = { measured: violations, violations, coordinates: Int32Array.of(0, 1, 2, 0), findings: [] };
  const checked = { violations: [...violations, { of: { ...violations[0]!.of, field: "range" as const } }] };
  const span = (...missed: readonly number[]) =>
    ({ unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], violations: Int32Array.from(missed) });
  assert.deepEqual(askBefore({ checked, timing }, [span(2, 4)]), [violations[1], violations[3]]);
  // A span for what is too quick alone goes through the same poses.
  for (const spans of [[span(2)], []])
    assert.deepEqual(askBefore({ checked, timing }, spans), [violations[0], violations[1], violations[3]]);
});
