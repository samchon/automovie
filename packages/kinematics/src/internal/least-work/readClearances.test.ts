import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedClearance, IAutoMovieRig, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { standCurve } from "../curve-writing/standCurve";
import { scoreMovement } from "../leg-solving/scoreMovement";
import { viewPieces } from "../motion-measuring/viewPieces";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { readClearances } from "./readClearances";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { acceptStaged } from "../test/acceptStaged";

test("closing on a carried solid counts the same submillimetre breach as closing at rest", () => {
  const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const during = spanOf(atMoment("start"));
  const interval = { start: 0, end: 1 };
  for (const lead of [1, 0.5]) for (const carry of [false, true]) for (const closing of [false, true]) for (const reverse of [false, true]) {
    const depth = closing ? 0.0008439571891226613 : 0.0004;
    const box = { id: "box", rig, by: { body: "carrier", relation: "holds" } };
    const jaw = { id: "jaw", rig, place: [0.2 - depth, [0, carry ? 1 : 0], 0] } as const;
    const { staging, schedule, motion } = playStated({
      end: 1, bodies: [
        { id: "carrier", rig, place: [0, [0, carry ? 1 : 0], 0] },
        ...(reverse ? [jaw, box] : [box, jaw]),
      ],
      statements: [
        { type: "relation", id: "holds", during, meet: "frames", lead,
          a: { type: "body", body: "carrier" }, b: { type: "body", body: "box" } },
        { type: "meeting", id: "contact", during, a: { bodies: ["jaw"] }, b: { bodies: ["box"] },
          law: { type: "solid", depth: 0, moves: "a" } },
      ],
    });
    const pieces = viewPieces(staging, motion);
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const rows = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
      staging, schedule, pieces, moving: [{ body: reverse ? 1 : 2, interval }], later: [], prepared, last: null,
    }));
    const answer = readClearances({
      staging, schedule, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      pieces, interval, masses: [], wanted: [], last: null, clearances: rows.map(({ clearance }) => clearance),
    });
    assert.deepEqual(answer.untested, []);
    // A shared lead makes the carrier part of the box's group too.
    // A one-way holder must never be charged for the carried object's gap.
    const pairs = closing ? (lead === 1 ? [[1, 2]] : [[0, reverse ? 1 : 2], [1, 2]]) : [];
    assert.deepEqual(answer.violations.map((miss) => [...miss.bodies]), pairs);
    for (const miss of answer.violations) {
      assert.deepEqual(miss.interval, interval);
      assert.ok(Math.abs(miss.remains.value + depth) < 1e-10);
    }
    const score = scoreMovement(staging, { answers: { requirements: [], supports: [], clearances: [answer] } });
    assert.equal(score.length, Number(closing));
  }
});

test("a measured solid miss still counts when it is below the shared clearance tolerance", () => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const interval = { start: 0, end: 1 };
  for (const law of [{ type: "solid", depth: 0, moves: "a" }, { type: "clear", margin: 0 }] as const) {
    const { staging, schedule, motion, numberOf } = playStated({
      end: 1, bodies: [{ id: "one", rig }, { id: "two", rig }],
      statements: [{
        type: "meeting", id: "apart", during: spanOf(atMoment("start")),
        a: { bodies: ["one"] }, b: { bodies: ["two"] }, law,
      }],
    });
    const props = {
      staging, schedule, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      pieces: viewPieces(staging, motion), interval, masses: [], wanted: [], last: null,
    };
    const slack = law.type === "solid" ? 0.0005 : 0.001;
    for (const depth of [slack, AutoMovieGeometryMath.adjacentFloat64(slack, true), 0.0008439571891226613, 0.001]) {
      for (const body of [0, 1]) {
        const answer = readClearances({ ...props, clearances: [{
          statement: numberOf("apart"), gap: 0, answer: "below", interval,
          a: { body, link: 0 }, b: { body: 1 - body, link: 0 }, least: -depth, worst: 0.83828125, missing: null,
        }] });
        assert.deepEqual(answer.untested, []);
        assert.equal(answer.violations[0]!.remains.value, -depth);
        assert.equal(answer.violations[0]!.weight, depth / slack);
        const score = scoreMovement(staging, { answers: { requirements: [], supports: [], clearances: [answer] } });
        assert.equal(score.length, Number(depth > slack));
      }
    }
  }
});

test.each([2, 32, 64])("each clearance needs its own link and time among %d pairs", (count): void => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const bodies = Array.from({ length: count + 1 }, (_, i) => ({ id: "box" + i, rig }));
  const { staging, schedule, motion, numberOf } = playStated({
    end: 3, bodies, instants: { later: 2 },
    statements: [{
      type: "meeting", id: "apart", during: spanOf(atMoment("start")),
      a: { bodies: ["box0"] }, b: { bodies: bodies.slice(1).map(({ id }) => id) },
      law: { type: "clear", margin: 0.01 },
    }],
  });
  const interval = { start: 0, end: 1 };
  const props = {
    staging, schedule, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    pieces: viewPieces(staging, motion), interval, masses: [], wanted: [], last: null,
  };
  const all = bodies.slice(1).map((_, i): IAutoMovieResolvedClearance => ({
    statement: numberOf("apart"), gap: 0.01, answer: "clear", interval,
    a: { body: 0, link: 0 }, b: { body: i + 1, link: 0 }, least: 1, worst: null, missing: null,
  }));
  const [first, ...rest] = all;
  const check = (...more: IAutoMovieResolvedClearance[]) => readClearances({ ...props, clearances: [...rest, ...more] });
  const times = (...more: IAutoMovieResolvedClearance[]) => check(...more).untested.map((one) => one.interval);
  let visits = 0;
  let visitsB = 0;
  const counted = all.map((pair) => ({
    ...pair,
    get a() { ++visits; return pair.a; },
    get b() { ++visitsB; return pair.b; },
  }));
  assert.deepEqual(readClearances({ ...props, clearances: counted }), { violations: [], untested: [] });
  assert.equal(visits, count);
  assert.equal(visitsB, count);
  assert.deepEqual(times(), [interval]);
  assert.deepEqual(times(rest[0]!), [interval]);
  assert.deepEqual(times({ ...first!, interval: { start: 2, end: 3 } }), [interval]);
  const early = { ...first!, interval: { start: 0, end: 0.25 } };
  const late = { ...first!, interval: { start: 0.5, end: 1 } };
  assert.deepEqual(times(late, early), [{ start: 0.25, end: 0.5 }]);
  assert.deepEqual(times({ ...first!, a: first!.b, b: first!.a }), []);
  const below = { ...first!, answer: "below" as const, interval: motion.interval, worst: 2.5, least: 0 };
  assert.deepEqual(check(below).violations, []);
  assert.deepEqual(times(below), [interval]);
  const inside = check({ ...below, worst: 0.5 });
  assert.deepEqual(inside.untested, []);
  assert.deepEqual(inside.violations.map(({ interval, worst, remains }) => [interval, worst, remains.value]),
    [[interval, 0.5, -0.01]]);
});

test("each clearance belongs only to its active window and actual solids", (): void => {
  const rig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  for (const shared of [false, true]) for (const empty of [false, true]) {
    const other = empty ? { ...rig, id: "empty", links: rig.links.map((link) => ({ ...link, solids: [] })) } : rig;
    const { staging, schedule, motion } = playStated({
      end: 3, instants: { later: 2 }, clearance: shared ? { margin: 0.01 } : null,
      bodies: [{ id: "one", rig }, { id: "two", rig: other }],
      statements: shared ? [] : [{
        type: "meeting", id: "apart", during: spanOf(atMoment("later")),
        a: { bodies: ["one"] }, b: { bodies: ["two"] }, law: { type: "clear", margin: 0.01 },
      }],
    });
    const ask = (end: number) => readClearances({
      staging, schedule, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      pieces: viewPieces(staging, motion), interval: { start: 0, end }, masses: [], wanted: [], last: null, clearances: [],
    }).untested.map(({ interval }) => interval);
    assert.deepEqual(ask(1), shared && !empty ? [{ start: 0, end: 1 }] : []);
    assert.deepEqual(ask(3), empty ? [] : [{ start: shared ? 0 : 2, end: 3 }]);
  }
});

test("a separated pair recruits the other rail again after a correction enters its gap", (): void => {
  const interval = { start: 0, end: 1 };
  const half = { x: 0.125, y: 0.125, z: 0.125 };
  const base = createBlockRig({ id: "base", half, mass: 1, sites: [] });
  const head = createBlockRig({ id: "head", half, mass: 1, sites: [] });
  const slider: IAutoMovieRig = {
    ...head, links: [...base.links, ...head.links],
    joints: [{
      id: "rail", parent: base.links[0]!.id, child: head.links[0]!.id,
      frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 },
        range: { least: -0.375, most: 1 }, rest: 0,
      }] },
    }],
  };
  const endOf = (body: string) => ({ bodies: [body], only: [{ body, part: head.links[0]!.id }] });
  const { staging, schedule, reads } = timeStaging({
    ...TRIAL_SETTING, id: "rails", end: atMoment("end"),
    bodies: ["driver", "other"].map((id) => placeBody(id, slider, {}, true)),
    statements: [momentAt("begin", 0), momentAt("end", 1), {
      type: "meeting", id: "apart", during: spanOf(atMoment("begin")),
      a: endOf("driver"), b: endOf("other"), law: { type: "clear", margin: 0.125 },
    }],
  });
  const common = { staging, schedule, reads, interval, masses: [], wanted: [], last: null };
  const prepared = AutoMovieKinematicsBaseChecking.prepare(common);
  const ground = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  let previous: AutoMovieKinematicsClearanceMeasuring.ILast | null = null;
  let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
  const attempt = (enters: boolean) => {
    // The first rail always violates its own range at the ends. Its head
    // reaches the other one only at midspan in the second movement.
    const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [0, 1].map((body) => ({
      body, interval, holder: -1,
      place: standCurve("place", [0, body === 0 ? -2.25 : -2, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      still: new Float64Array(1),
      coordinates: [{
        kind: "scalar", width: 1, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(body === 0 ? -0.5 : 0,
          body === 0 && enters ? 2 : 0, body === 0 && enters ? -2 : 0, 0),
      }],
    }));
    const movement = { staging, schedule, pieces, moving: [{ body: 0, interval }], later: [], prepared: ground };
    const measured = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...movement, last: previous }));
    previous = { ...movement, measured };
    const clearances = measured.map(({ clearance }) => clearance);
    assert.deepEqual(clearances, acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
      ...movement, last: null,
    })).map(({ clearance }) => clearance));
    assert.ok(clearances.length > 0);
    assert.equal(clearances.some(({ answer }) => answer === "below"), enters);
    const read = (rows: readonly IAutoMovieResolvedClearance[]) => {
      const props = { ...common, pieces, clearances: rows };
      const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...props, prepared, last }));
      assert.deepEqual(checked.spans, acceptStaged(AutoMovieKinematicsBaseChecking.check(props)).spans);
      if (rows === clearances) last = { ...props, checked };
      return [...new Set(checked.spans.flatMap(({ unknowns }) => unknowns.map(({ body }) => body)))];
    };
    assert.deepEqual(read(clearances), enters ? [0, 1] : [0]);
    if (enters) return;
    assert.deepEqual(read([]), [0, 1]);
    assert.deepEqual(read(clearances.map((row) => ({ ...row, least: row.gap }))), [0, 1]);
    assert.deepEqual(read(clearances.map((row) => ({ ...row, a: row.b, b: row.a }))), [0]);
    assert.deepEqual(read(clearances.map((row) => ({ ...row, interval: { start: 0, end: 0.5 } }))), [0, 1]);
    assert.deepEqual(read(clearances.map((row) => ({ ...row, answer: "untested", least: null }))), [0, 1]);
  };
  attempt(false);
  attempt(true);
  attempt(false);
});

test("a slide meeting a panel at zero speed can stop without moving either fixed root", (): void => {
  const interval = { start: 0, end: 1 };
  const half = { x: 0.125, y: 0.125, z: 0.125 };
  const base = createBlockRig({ id: "base", half, mass: 1, sites: [] });
  const head = createBlockRig({ id: "head", half, mass: 2, sites: [] });
  const panel = createBlockRig({ id: "panel", half, mass: null, sites: [] });
  const slider: IAutoMovieRig = {
    ...head, links: [...base.links, ...head.links],
    joints: [{
      id: "rail", parent: base.links[0]!.id, child: head.links[0]!.id,
      frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
      }] },
    }],
  };
  const observe = (law: IAutoMovieStagingMeetingLaw, departing: boolean, reverse: boolean) => {
    const driver = placeBody("driver", slider, {}, true);
    const stop = placeBody("stop", panel, {}, true);
    const { staging, schedule, reads } = timeStaging({
      ...TRIAL_SETTING, id: "rail", end: atMoment("end"),
      bodies: reverse ? [stop, driver] : [driver, stop],
      statements: [momentAt("begin", 0), momentAt("end", 1), {
        type: "meeting", id: "contact", during: spanOf(atMoment("begin")), law,
        a: { bodies: [driver.id], only: [{ body: driver.id, part: head.links[0]!.id }] },
        b: { bodies: [stop.id] },
      }],
    });
    const active = Number(reverse);
    const statement = staging.statements.findIndex((one) => one.statement.id === "contact");
    const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [0, 1].map((body) => ({
      body, interval, holder: -1,
      place: standCurve("place", [0, body === active ? -2.25 : 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      still: new Float64Array(Number(body === active)),
      // The gap starts at 20 mm and goes to zero at the middle. Only the acceleration after it changes.
      coordinates: body === active ? [{
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1),
        coefficients: Float64Array.of(-0.02, 0.08, -0.08, 0, 0, 0, departing ? -0.08 : 0.08, 0),
      }] : [],
    }));
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) });
    assert.ok(prepared.success);
    const measured = AutoMovieKinematicsClearanceMeasuring.measure({
      staging, schedule, pieces, moving: [{ body: active, interval }], later: [], last: null, prepared: prepared.value,
    });
    assert.ok(measured.success);
    const checked = AutoMovieKinematicsBaseChecking.check({
      staging, schedule, reads, interval, pieces, masses: [], wanted: [], last: null,
      clearances: measured.value.map(({ clearance }) => clearance),
    });
    assert.ok(checked.success);
    const misses = checked.value.answers.clearances.flatMap(({ violations }) => violations);
    return {
      law, departing, active,
      gaps: measured.value.map(({ clearance: c, away }) => [c.answer, c.least, c.worst, away]),
      may: reads.statements[statement]!.may,
      paths: misses.map((miss) => miss.reads),
      spans: checked.value.spans.map(({ unknowns, seconds }) => ({ unknowns, seconds: [...seconds] })),
    };
  };
  const laws = [
    { type: "pass" }, { type: "clear", margin: 0 },
    { type: "solid" }, { type: "solid", moves: "a" }, { type: "solid", moves: "b" },
    { type: "solid", moves: "none" }, { type: "solid", depth: 0.03 },
  ] as const;
  const all = [false, true].flatMap((reverse) =>
    laws.flatMap((law) => [observe(law, false, reverse), observe(law, true, reverse)]));
  const report = JSON.stringify(all);
  for (const { law, departing, active, paths, spans } of all) {
    const missed = !departing && law.type !== "pass" && !(law.type === "solid" && law.depth !== undefined);
    assert.equal(paths.length, Number(missed), report);
    const stops = missed && (law.type === "clear" || (law.type === "solid" && (law.moves === undefined || law.moves === "a")));
    assert.deepEqual(spans.flatMap(({ unknowns }) => unknowns),
      stops ? [{ body: active, root: false, coordinates: Int32Array.of(0) }] : [], report);
  }
});
