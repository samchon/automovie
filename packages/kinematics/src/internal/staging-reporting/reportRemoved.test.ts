import type { IAutoMovieStagedCurve, IAutoMovieStaging, IAutoMovieStagingAddition } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { standCurve } from "../curve-writing/standCurve";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { writeRest } from "../test/writeRest";
import { reportRemoved } from "./reportRemoved";

const shift = (x: number, start = 0, end = 2) => standCurve("place", [x, 0, 0], { start, end });
const part = (addition: number, move: IAutoMovieStagedCurve) => ({ addition, target: 0, move, turn: shift(0) });
const goal = (statement: number, place: IAutoMovieStagedCurve) => ({ statement, target: 0, place, attitude: null });

/** A single frame at the origin with independent additions along X. */
function standing(spans: readonly (readonly [string, string])[]) {
  const declared: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "stand", end: atMoment("end"),
    bodies: [placeBody("rod", createRowRig("rod", ["angle"]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      ...spans.map(([from, to], i): IAutoMovieStagingAddition => ({
        type: "addition", id: `shift${i}`, during: spanOf(atMoment(from), atMoment(to)), ramp: 0,
        law: { type: "keys", curve: { keys: [{ at: atMoment(from), value: 1 }] } },
        on: [{ type: "frame", frame: onBody("rod"), in: TRIAL_WORLD, move: { x: 1, y: 0, z: 0 } }],
      })),
    ],
  };
  const { staging, schedule } = timeStaging(declared);
  const motion = acceptStaged(writeRest(declared, 2));
  return createContext({ staging, schedule, motion }, motion);
}

test("a common goal extends beyond its first owner, while separate goals keep their own seconds", () => {
  const context = standing([["begin", "middle"], ["middle", "end"]]);
  const early = part(3, shift(1));
  const late = part(4, shift(2));
  for (const frames of [[early, late], [late, early]]) {
    const added = { parts: [], frames };
    const shared = reportRemoved(context, { added, wanted: [goal(3, shift(0.5))] });
    near(shared.get(3)!.removed!, 0.5, 1e-12, "first shift");
    near(shared.get(4)!.removed!, 0.25, 1e-12, "second shift");
    const first = goal(3, shift(0.75, 0, 1));
    const second = goal(4, shift(0.25, 1, 2));
    for (const wanted of [[first, second], [second, first]]) {
      const separate = reportRemoved(context, { added, wanted });
      near(separate.get(3)!.removed!, 0.75, 1e-12, "first place");
      near(separate.get(4)!.removed!, 0.125, 1e-12, "second place");
    }
    const partial = reportRemoved(context, { added, wanted: [first, goal(4, shift(1, 1, 1.5))] });
    near(partial.get(3)!.removed!, 0.75, 1e-12, "covered place");
    assert.deepEqual(partial.get(4), { removed: null, missing: "place to which the additions led this frame" });
  }
});

test("a wave removed in full can vanish at the start, middle and end", () => {
  const context = standing([["begin", "middle"]]);
  const wave = { ...shift(0, 0, 1), coefficients: Float64Array.of(0, 0.5, -1.5, 1, 0, 0, 0, 0, 0, 0, 0, 0) };
  const added = { parts: [], frames: [part(3, wave)] };
  const report = reportRemoved(context, { added, wanted: [goal(3, wave)] });
  near(report.get(3)!.removed!, 1, 1e-12, "loss at an interior extremum");
});

test("a turn and a shift use their own goals and physical units on disjoint seconds", () => {
  const context = standing([["begin", "end"]]);
  const frame = { ...part(3, shift(2, 0, 1)), turn: shift(60, 1, 2) };
  const added = { parts: [], frames: [frame] };
  const { x, y, z, w } = turnBy("x", 45);
  const attitude = standCurve("attitude", [x, y, z, w], { start: 1, end: 2 });
  const place = goal(3, shift(0.5, 0, 1));
  const report = reportRemoved(context, { added, wanted: [{ ...place, attitude }] });
  near(report.get(3)!.removed!, 0.75, 1e-12, "three quarters of the turn");
  const partial = reportRemoved(context, { added, wanted: [place] });
  assert.deepEqual(partial.get(3), { removed: null, missing: "attitude to which the additions led this frame" });
});

test("opposite shifts share a deficit only while both curves last", () => {
  const context = standing([["begin", "end"], ["begin", "end"]]);
  const added = { parts: [], frames: [part(3, shift(1)), part(4, shift(-3, 0, 1))] };
  const found = reportRemoved(context, { added, wanted: [goal(3, shift(0.5))] });
  near(found.get(3)!.removed!, 0.5, 1e-12, "after the other shift ends");
  near(found.get(4)!.removed!, 0, 1e-12, "the deficit points the other way");
});

test("only a requested removal report reads the added frames of a played motion", () => {
  for (const size of [4, 8]) {
    const { staging, motion, schedule } = standing(Array.from({ length: size }, () => ["begin", "end"] as const));
    const visits = new Uint32Array(size);
    const frames = Array.from({ length: size }, (_, i) => ({
      ...part(i + 3, shift(1)),
      get addition(): number {
        visits[i] = visits[i]! + 1;
        return i + 3;
      },
    }));
    const report = (detailed: boolean) => AutoMovieKinematicsStagingReporting.report({
      staging: {
        ...staging,
        staging: { ...staging.staging, report: detailed ? ["removed"] : [] },
      },
      motion, schedule, laid: motion, assumed: [], untested: [], rounds: [], held: [], masses: [],
      added: { parts: [], frames }, wanted: [goal(3, shift(1))],
    });
    const quiet = report(false);
    assert.ok(quiet.success);
    assert.deepEqual(visits, new Uint32Array(size));
    const full = report(true);
    assert.ok(full.success);
    // Each target is selected once and may be copied once to resolve its frame.
    for (const count of visits) assert.ok(count > 0 && count <= 2);
    for (let i = 0; i < size; ++i)
      near(full.value.statements[i + 3]!.removed!, 1 / size, 1e-12, "shared displacement");
    assert.deepEqual(quiet, {
      ...full,
      value: {
        ...full.value,
        asked: [],
        statements: full.value.statements.map(one => ({ ...one, removed: null })),
      },
    });
    visits.fill(0);
    assert.deepEqual(report(false), quiet);
    assert.deepEqual(visits, new Uint32Array(size));
  }
});

test("grouping visits each target a bounded number of times and skips them without a base", () => {
  for (const count of [32, 64]) {
    const context = standing(Array.from({ length: count }, () => ["begin", "end"] as const));
    let visits = 0;
    const frames = Array.from({ length: count }, (_, i) => ({
      ...part(i + 3, shift(1)),
      get addition(): number { ++visits; return i + 3; },
    }));
    const props = { added: { parts: [], frames }, wanted: [goal(3, shift(1))] };
    const skipped = reportRemoved({ ...context, laid: null }, props);
    assert.equal(skipped.get(3)?.missing, "motion before the corrections");
    assert.equal(visits, 0);
    const found = reportRemoved(context, props);
    for (const [number, answer] of found)
      near(answer.removed!, 1 / count, 1e-12, `share of ${number}`);
    assert.equal(found.size, count);
    // Lookup and copying the resolved target need at most two visits per frame.
    assert.ok(visits > 0 && visits <= 2 * count);
  }
});
