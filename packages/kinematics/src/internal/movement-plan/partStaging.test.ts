import type { IAutoMovieStagingAddition, IAutoMovieStagingPath } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { partStaging } from "./partStaging";

test("two ordered roots share their readers, and clearance puts all four solids together", (): void => {
  const rig = createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  for (const clearance of [null, { margin: 0.01 }]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "groups", clearance, end: atMoment("end"),
      bodies: [
        placeBody("first", rig), placeBody("second", rig),
        placeBody("third", rig, { in: onBody("first") }), placeBody("fourth", rig, { in: onBody("second") }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    assert.deepEqual(partStaging(timed).filter(({ bodies }) => bodies.length).map(({ bodies }) => [...bodies]),
      clearance === null ? [[0, 2], [1, 3]] : [[0, 1, 2, 3]]);
  }
});

test.each([4, 8])("a changed arm prepares only its own checks and preserves the order and values of a fresh look (%d arms)", (size): void => {
  const ids = ["one", "two", "three", "four", "five", "six", "seven", "eight"].slice(0, size);
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, drawChain(id, [{ length: 1 }]), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...ids.map((body) => goalOnValue({ body, id: body + "Goal", at: atMoment("end"), of: "joint-1", axis: "turn", value: 0, spread: 0 })),
    ],
  });
  const { staging, reads, schedule } = timed;
  const { pieces } = acceptStaged(layBase(timed));
  const first: AutoMovieKinematicsBaseChecking.IProps = {
    staging, reads, schedule, pieces, interval: { start: 0, end: 1 }, last: null,
    clearances: [], wanted: [], masses: [],
  };
  const base = AutoMovieKinematicsBaseChecking.prepare(first);
  const bodies: number[] = [];
  const statements: number[] = [];
  const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
    ...base, parts: (props, rig, statement) => base.parts(props,
      (body) => { bodies.push(body); return rig(body); },
      (number) => { statements.push(number); return statement(number); }),
  };
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...first, prepared }));
  assert.deepEqual(bodies.splice(0), [...ids.keys()]);
  assert.deepEqual(statements.splice(0), [0, 1, ...ids.map((_, i) => i + 2)]);
  const changed = { ...first, pieces: pieces.map((one) => one.body === 2
    ? { ...one, coordinates: [lineCurve("scalar", 0, 1, [0], [45])] } : one) };
  const next = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...changed, prepared, last: { ...first, checked } }));
  assert.deepEqual(next, acceptStaged(AutoMovieKinematicsBaseChecking.check(changed)));
  assert.ok(next.violations.some(({ statement }) => statement === 4));
  assert.deepEqual(bodies.splice(0), [2]);
  assert.deepEqual(statements.splice(0), [4]);
  const repeated = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...changed, prepared, last: { ...changed, checked: next } }));
  assert.deepEqual(repeated, next);
  assert.deepEqual(bodies, []);
  assert.deepEqual(statements, []);
  const undo = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...first, prepared, last: { ...changed, checked: repeated } }));
  assert.deepEqual(undo, checked);
  assert.deepEqual(bodies, [2]);
  assert.deepEqual(statements, [4]);
});

test("independent wanted edit cannot take a check from a removed or reordered body by its former number", () => {
  const inputs = (ids: readonly string[]): AutoMovieKinematicsBaseChecking.IProps => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "numbering", end: atMoment("end"),
      bodies: ids.map((id) => placeBody(id, drawChain(id, [{ length: 1 }]), {}, true)),
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        goalOnValue({ body: "kept", id: "goal", at: atMoment("end"), of: "joint-1", axis: "turn", value: 0, spread: 0 }),
      ],
    });
    const { staging, schedule, reads } = timed;
    return {
      staging, schedule, reads, interval: { start: 0, end: 1 }, pieces: acceptStaged(layBase(timed)).pieces,
      clearances: [], wanted: [], masses: [], last: null,
    };
  };
  const initial = inputs(["removed", "kept"]);
  const earlier = { ...initial, checked: acceptStaged(AutoMovieKinematicsBaseChecking.check(initial)) };
  for (const ids of [["kept"], ["kept", "removed"]]) {
    const current = inputs(ids);
    const changed = {
      ...current, pieces: current.pieces.map((piece) => piece.body === 0
        ? { ...piece, coordinates: [lineCurve("scalar", 0, 1, [0], [45])] } : piece),
    };
    const fresh = acceptStaged(AutoMovieKinematicsBaseChecking.check(changed));
    assert.ok(fresh.violations.some(({ statement }) => statement === 2));
    for (const history of [{ last: earlier }, { beside: [earlier] }]) {
      const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...changed, ...history }));
      assert.deepEqual(checked, fresh);
      for (const row of checked.answers.requirements)
        assert.ok(!earlier.checked.answers.requirements.includes(row));
    }
    const last = { ...changed, checked: fresh };
    assert.deepEqual(acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...initial, last })), earlier.checked);
  }
});

test("independent wanted edit prepares just the changed path and reselects span targets", () => {
  const ids = ["left", "right"];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "paths", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, drawChain(id, [{ length: 1 }]), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...ids.map((id): IAutoMovieStagingPath => ({
        type: "path", id: id + "Path", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
        course: {
          type: "points", frame: onBody(id, "tip"), in: TRIAL_WORLD, attitude: { type: "free" },
          points: [{ place: { x: 0, y: 1, z: 0 } }, { place: { x: 0, y: 0, z: 1 } }],
        },
      })),
    ],
  });
  const { staging, reads, schedule } = timed;
  const { pieces } = acceptStaged(layBase(timed));
  const interval = { start: 0, end: 1 };
  const input = { staging, reads, schedule, interval, clearances: [], masses: [] };
  const base = AutoMovieKinematicsBaseChecking.prepare(input);
  const bodies: number[] = [];
  const statements: number[] = [];
  let comparing = false;
  let comparisons = 0;
  const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
    ...base, parts: (props, rig, statement) => {
      comparing = true;
      const rows = base.parts(props,
        (body) => { comparing = false; bodies.push(body); return rig(body); },
        (number) => { comparing = false; statements.push(number); return statement(number); });
      comparing = false;
      assert.deepEqual([...props.wantedOf.selected].map(([n, slots]) => [n, ...slots.keys()]).sort(), [[2, 0], [3, 0]]);
      return rows;
    },
  };
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  const look = (wanted: AutoMovieKinematicsBaseChecking.IProps["wanted"], changed: "all" | "left" | "right" | "none", now = pieces) => {
    const current = { ...input, wanted, pieces: now };
    const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...current, last, prepared }));
    assert.deepEqual(checked, acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...current, last: null })));
    assert.deepEqual(bodies.splice(0), changed === "all" ? [0, 1] : changed === "left" ? [0] : changed === "right" ? [1] : []);
    assert.deepEqual(statements.splice(0), changed === "all" ? [0, 1, 2, 3] : changed === "left" ? [2] : changed === "right" ? [3] : []);
    last = { ...current, checked };
    return checked;
  };
  const left = { statement: 2, target: 0, place: standCurve("place", [0, 1, 0], interval), attitude: null };
  const right = { ...left, statement: 3 };
  const moved = { ...left, place: standCurve("place", [0, 0, 1], interval) };
  const turned = { ...moved, attitude: standCurve("attitude", [0, 0, 0, 1], interval) };
  const initial = look([left, right], "all");
  const first = { ...input, pieces, wanted: [left, right], checked: initial };
  // Span selection follows the requirement walk. A failure there must
  // leave the completed look available for a retry.
  assert.throws(() => AutoMovieKinematicsBaseChecking.check({
    ...input, pieces, wanted: [moved, right], last: first,
    prepared: { ...prepared, graph: () => { throw new Error("interrupted span selection"); } },
  }), /interrupted span selection/);
  assert.deepEqual(bodies.splice(0), [0]);
  assert.deepEqual(statements.splice(0), [2]);
  look([left, right], "none");
  look([moved, right], "left");
  look([moved, left, right], "none");
  look([left, right], "left");
  look([moved, left, right], "left");
  look([turned, right], "left");
  assert.ok(look([right], "left").untested.length > 0);
  look([right], "none");
  const ordered = pieces.slice();
  for (const [i, piece] of pieces.entries())
    Object.defineProperty(ordered, i, { get() { if (comparing) ++comparisons; return piece; } });
  look([left, right], "left", ordered);
  assert.equal(comparisons, pieces.length);
  look([moved, right], "left", ordered);
  assert.equal(comparisons, pieces.length);

  // A new piece with the same ordered offers can keep the other arm.
  // When both inputs differ, the group shortcut must give way to the
  // ordinary per-curve checks, even on the same clock.
  const changedLeft = pieces.map((piece) => piece.body === 0 ? { ...piece } : piece);
  look([moved, right], "left", changedLeft);
  look([moved, right], "left");
  const movedRight = { ...moved, statement: 3 };
  look([moved, movedRight], "all", changedLeft);
  look([moved, right], "all");

  const split = pieces.flatMap((piece) => piece.body === 1 ? [
    { ...piece, interval: { start: 0, end: 0.4 } }, { ...piece, interval: { start: 0.4, end: 1 } },
  ] : [piece]);
  const pathParts = (checked: AutoMovieKinematicsBaseChecking.IChecked, number: number) => {
    const parts = checked.answers.requirements.find((one) => one.asked?.name === `${number}/0/`)?.parts;
    assert.ok(parts?.length);
    return parts;
  };
  for (const target of [moved, left]) {
    const sameLeft: boolean = target === moved;
    const divided = look([target, right], sameLeft ? "right" : "all", split);
    const restored = look([moved, right], sameLeft ? "right" : "all");
    // Only body 1 (statement 3) is split at 0.4; independent body 0 (statement 2) keeps its uncut parts.
    const cutRight = pathParts(divided, 3);
    const uncutRight = pathParts(restored, 3);
    assert.ok(cutRight.some(({ end }) => end === 0.4));
    assert.ok(cutRight.some(({ start }) => start === 0.4));
    assert.ok(uncutRight.some(({ start, end }) => start < 0.4 && end > 0.4));
    assert.ok(uncutRight.every((part) => !cutRight.includes(part)));
    const cutLeft = pathParts(divided, 2);
    const uncutLeft = pathParts(restored, 2);
    for (const parts of [cutLeft, uncutLeft]) {
      assert.ok(parts.every(({ start, end }) => start !== 0.4 && end !== 0.4));
      assert.ok(parts.some(({ start, end }) => start < 0.4 && end > 0.4));
    }
    if (sameLeft) assert.equal(uncutLeft, cutLeft);
    else assert.ok(uncutLeft.every((part) => !cutLeft.includes(part)));
  }

  const rising = lineCurve("place", 0, 0.5, [0, 0, 1], [0, 0, 2]);
  const second = lineCurve("place", 0.5, 1, [0, 0, 2], [0, 0, 1]);
  const bent = { ...left, place: {
    ...rising, times: Float64Array.of(0, 0.5, 1),
    coefficients: Float64Array.of(...rising.coefficients, ...second.coefficients),
  } };
  const corner = look([bent, right], "left");
  const smooth = look([{ ...bent, bends: new Float64Array(0) }, right], "none");
  assert.equal(pathParts(corner, 2), pathParts(smooth, 2));
  assert.ok(corner.spans.some((span) => span.seconds.includes(0.5)));
  assert.ok(smooth.spans.length > 0 && smooth.spans.every((span) => !span.seconds.includes(0.5)));
  const stale: AutoMovieKinematicsBaseChecking.IProps = { ...input, pieces, wanted: first.wanted, prepared, last: first };
  assert.deepEqual(acceptStaged(AutoMovieKinematicsBaseChecking.check(stale)), initial);
  assert.deepEqual(bodies, [0, 1]);
  assert.deepEqual(statements, [0, 1, 2, 3]);
});

const add = (id: string, ...bodies: readonly string[]): IAutoMovieStagingAddition => ({
  type: "addition", id, during: spanOf(atMoment("start"), atMoment("end")), ramp: 0,
  law: { type: "keys", curve: { keys: [{ at: atMoment("start"), value: 1 }] } },
  on: bodies.map((body) => ({ type: "frame", frame: onBody(body), in: TRIAL_WORLD, move: { x: 0, y: 0.1, z: 0 } })),
});

test.each([8, 16])("independent wanted edit looks up %d earlier frame slots in one pass per check", (count) => {
  const interval = { start: 0, end: 1 };
  let during = false;
  let probes = 0;
  const sources = Array.from({ length: count }, (_, i) => ({
    get statement() {
      if (during) ++probes;
      return 3 + 2 * i;
    },
    target: 1,
    place: standCurve("place", [0, i, 0], interval), attitude: null,
  }));
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "inherited", clearance: null, end: atMoment("end"),
    bodies: ["other", "moving"].map((id) => placeBody(id, createBlockRig({
      id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
    }), {}, true)),
    statements: [
      momentAt("start", 0), momentAt("end", 1), add("before", "moving"),
      ...sources.flatMap((_, i) => [add("source" + i, "other", "moving"), add("reader" + i, "moving")]),
    ],
  });
  const { staging, schedule, reads } = timed;
  const input: AutoMovieKinematicsBaseChecking.IProps = {
    staging, reads, schedule, pieces: acceptStaged(layBase(timed)).pieces, interval, masses: [],
    clearances: [], wanted: [], last: null,
  };
  const base = AutoMovieKinematicsBaseChecking.prepare(input);
  const statements: number[] = [];
  let visits = 0;
  const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
    ...base,
    parts(props, rig, statement) {
      during = true;
      try {
        const rows = base.parts(props, rig, (n) => { statements.push(n); return statement(n); });
        during = false;
        const selected = props.wantedOf.selected;
        assert.equal(selected.get(2)?.get(0), null);
        for (const source of sources) {
          assert.equal(selected.get(source.statement)?.get(0), null);
          assert.equal(selected.get(source.statement)?.get(1), source);
          assert.equal(selected.get(source.statement + 1)?.get(0), source);
        }
        return rows;
      } finally {
        during = false;
      }
    },
  };
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  for (const step of [0, 1]) {
    // The first eligible entry in reverse order is the immediate predecessor.
    // An earlier missing request must never borrow a later one.
    const wanted = new Proxy([...sources].reverse(), {
      get(target, name, receiver) {
        if (during && typeof name === "string" && /^\d+$/.test(name)) ++visits;
        return Reflect.get(target, name, receiver);
      },
    });
    const current = { ...input, wanted };
    visits = 0;
    probes = 0;
    const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...current, prepared, last }));
    assert.deepEqual(checked, acceptStaged(AutoMovieKinematicsBaseChecking.check(current)));
    assert.equal(visits, count);
    // One read per source to identify its frame, two to keep a new
    // minimum, then one binary search per reader and the earlier miss.
    if (step === 1)
      assert.ok(probes <= count * 3 + (count + 1) * (Math.log2(count) + 1));
    assert.deepEqual(statements.splice(0), step === 0 ? [...staging.statements.keys()] : []);
    last = { ...current, checked };
  }
});

test("independent wanted edit rotates missing and inherited addition slots even when a row survives", () => {
  for (const clearance of [null, { margin: 0.01 }]) {
    const ids = ["first", "second", "third"];
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "additions", clearance, end: atMoment("end"),
      bodies: ids.map((id) => placeBody(id, createBlockRig({
        id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
      }), {}, true)),
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        add("pair", "first", "second"), add("again", "second"), add("apart", "third"),
      ],
    });
    const { staging, schedule, reads } = timed;
    const interval = { start: 0, end: 1 };
    const input: AutoMovieKinematicsBaseChecking.IProps = {
      staging, reads, schedule, pieces: acceptStaged(layBase(timed)).pieces, interval, masses: [],
      clearances: [], wanted: [], last: null,
    };
    const base = AutoMovieKinematicsBaseChecking.prepare(input);
    const bodies: number[] = [];
    const statements: number[] = [];
    let chosen: AutoMovieKinematicsBaseChecking.IWanted | null | undefined;
    let slots = 0;
    const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
      ...base,
      parts(props, rig, statement) {
        const rows = base.parts(props,
          (body) => { bodies.push(body); return rig(body); },
          (number) => { statements.push(number); return statement(number); });
        chosen = props.wantedOf.selected.get(3)?.get(0);
        slots = [...props.wantedOf.selected.values()].reduce((count, row) => count + row.size, 0);
        return rows;
      },
    };
    const a = { statement: 2, target: 0, place: standCurve("place", [0, 0, 0], interval), attitude: null };
    const source = { ...a, target: 1 };
    const apart = { ...a, statement: 4 };
    const direct = { ...a, statement: 3 };
    const shifted = { ...source, place: standCurve("place", [0, 1, 0], interval) };
    let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
    for (const [wanted, selected, change] of [
      [[apart], null, "initial"], [[a, apart], null, "pair"],
      [[a, source, apart], source, "pair"], [[a, source, direct, apart], direct, "none"],
      [[a, source, apart], source, "none"], [[shifted, a, source, apart], shifted, "pair"],
      [[a, source, apart], source, "pair"], [[apart], null, "pair"], [[apart], null, "none"],
    ] as const) {
      const current: AutoMovieKinematicsBaseChecking.IProps = { ...input, wanted };
      const checked: AutoMovieKinematicsBaseChecking.IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...current, prepared, last }));
      assert.deepEqual(checked, acceptStaged(AutoMovieKinematicsBaseChecking.check(current)));
      assert.equal(chosen, selected);
      assert.equal(slots, 4);
      assert.deepEqual(bodies.splice(0), change === "none" ? [] : change === "initial" || clearance ? [0, 1, 2] : [0, 1]);
      assert.deepEqual(statements.splice(0), change === "none" ? [] : change === "initial" ? [0, 1, 2, 3, 4] :
        clearance ? [2, 3, 4] : [2, 3]);
      last = { ...current, checked };
    }
  }
});
