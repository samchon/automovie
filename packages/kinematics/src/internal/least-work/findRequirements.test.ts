import type { IAutoMovieResolvedPieces, IAutoMovieStagingPath } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { findRequirements } from "./findRequirements";
import { keepAnswers } from "./keepAnswers";
import { prepareCheck } from "./prepareCheck";
import { prepareHeldReads } from "./prepareHeldReads";

test.each([8, 16])("a first look shares one empty lookup and charges every new part of %i hinges", (count: number) => {
  const hinges: string[] = Array.from({ length: count }, (_, i) => `hinge${i}`);
  const { staging, schedule, reads } = timeStaging({
    ...TRIAL_SETTING, id: "cold", end: atMoment("end"),
    bodies: [placeBody("arm", createRowRig("arm", hinges, { speed: 1 }), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  });
  const props: AutoMovieKinematicsBaseChecking.IProps = {
    staging, schedule, reads, interval: { start: 0, end: 1 },
    pieces: [{
      body: 0, holder: -1, interval: { start: 0, end: 1 },
      place: null, attitude: null, still: new Float64Array(count),
      coordinates: hinges.map(() => lineCurve("scalar", 0, 1, [0], [10])),
    }],
    masses: [], clearances: [], wanted: [], last: null, beside: [],
  };
  const keep: ReturnType<typeof keepAnswers> = keepAnswers(props);
  type Standing = ReturnType<typeof keep>;
  const seen: Set<Standing> = new Set();
  let visits: number = 0;
  let debits: number = 0;
  const actual: ReturnType<typeof findRequirements> = findRequirements(props, (...args) => {
    ++visits;
    const result: Standing = keep(...args);
    seen.add(result);
    return result;
  }, prepareHeldReads(props), undefined, undefined, {
    debit(resource, amount = 1) {
      assert.equal(resource, "operations");
      debits += amount;
    },
    reserve: () => assert.fail("Unexpected scratch reservation"),
  });
  assert.equal(visits, actual.length);
  assert.equal(seen.size, 1);
  const [empty] = seen;
  assert.ok(empty && Object.isFrozen(empty) && Object.isFrozen(empty.sources));
  assert.equal(new Set(actual).size, actual.length);
  assert.equal(actual.filter((answer) => answer.violations.some(
    ({ of }) => of.type === "limit" && of.field === "speed",
  )).length, count);
  let misses: number = 0;
  const reference: ReturnType<typeof findRequirements> = findRequirements(props, () => ({
    whole: null,
    sources: [{ contacts: null, part: () => { ++misses; return null; } }],
  }), prepareHeldReads(props));
  assert.ok(misses >= count);
  assert.equal(debits, misses);
  assert.deepEqual(actual, reference);
  assert.deepEqual(findRequirements(props, keep, prepareHeldReads(props)), reference);
  const stop: Error = new Error("Exhausted");
  assert.throws(() => findRequirements(props, keep, prepareHeldReads(props), undefined, undefined, {
    debit: () => { throw stop; },
    reserve: () => assert.fail("Unexpected scratch reservation"),
  }), (error: unknown) => error === stop);
});

test("independent wanted edit keeps both earlier sides and the other prescribed track at a late seam", () => {
  for (const duration of [10, 20, 100]) {
    const ids = ["near", "far"];
    const { staging, reads, schedule, passes } = timeStaging({
      ...TRIAL_SETTING, id: "lines", end: atMoment("end"),
      bodies: ids.map((id) => placeBody(id, createBlockRig({
        id, mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [],
      }))),
      statements: [
        momentAt("start", 0), momentAt("end", duration),
        ...ids.map((id): IAutoMovieStagingPath => ({
          type: "path", id: id + "Path", during: spanOf(atMoment("start"), atMoment("end")), pace: { type: "eased" },
          course: {
            type: "points", in: TRIAL_WORLD, frame: onBody(id), attitude: { type: "free" },
            points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 1 } }],
          },
        })),
      ],
    });
    const interval = { start: 0, end: duration };
    const pieceRates = ids.map(() => new Array<number>(duration).fill(0));
    let checking = false;
    let inStatement = false;
    // Bounds and values visit both c0 and c1. Only a derivative visits
    // c1 without c0. Each rate-only read corresponds to one sampled instant.
    const rates = ids.map(() => 0);
    const wanted = ids.map((_, body) => {
      const curve = standCurve("place", [body, 0, 0], interval);
      const coefficients = new Proxy(curve.coefficients, {
        get(target, key) {
          if (checking && (key === "0" || key === "1"))
            rates[body] = rates[body]! + (key === "1" ? 1 : -1);
          return Reflect.get(target, key, target);
        },
      });
      const place = { ...curve, get coefficients() { return checking ? coefficients : curve.coefficients; } };
      return { statement: body + 2, target: 0, place, attitude: null };
    });
    const observePiece = (piece: IAutoMovieResolvedPieces): IAutoMovieResolvedPieces => {
      const curve = piece.place!;
      const coefficients = new Proxy(curve.coefficients, {
        get(target, key) {
          if (inStatement && (key === "0" || key === "1"))
            pieceRates[piece.body]![piece.interval.start] =
              pieceRates[piece.body]![piece.interval.start]! + (key === "1" ? 1 : -1);
          return Reflect.get(target, key, target);
        },
      });
      return {
        ...piece,
        place: { ...curve, get coefficients() { return inStatement ? coefficients : curve.coefficients; } },
      };
    };
    const pieces = ids.flatMap((_, body) =>
      Array.from({ length: duration }, (__, start): IAutoMovieResolvedPieces => {
        const time = { start, end: start + 1 };
        return observePiece({
          body, interval: time, holder: -1, coordinates: [], still: new Float64Array(0),
          place: standCurve("place", [body, 0, 0], time),
          attitude: standCurve("attitude", [0, 0, 0, 1], time),
        });
      }));
    const changed = pieces.map((piece) => piece.body === 0 && piece.interval.end === duration
      ? observePiece({ ...piece, place: lineCurve("place", duration - 1, duration, [0, 0, 0], [0, 0, 1]) }) : piece);
    const input: AutoMovieKinematicsBaseChecking.IProps = { staging, schedule, reads, pieces, interval, wanted, last: null, clearances: [], masses: [] };
    const base = prepareCheck(input);
    const asked: number[] = [];
    const rigs: number[] = [];
    const prepared: AutoMovieKinematicsBaseChecking.IPrepared = {
      ...base,
      parts: (props, rig, statement) => {
        checking = true;
        try {
          return base.parts(props,
            (body) => { rigs.push(body); return rig(body); },
            (number) => {
              asked.push(number);
              inStatement = true;
              try {
                return statement(number);
              } finally {
                inStatement = false;
              }
            });
        } finally {
          checking = false;
        }
      },
    };
    const parts = (checked: AutoMovieKinematicsBaseChecking.IChecked, number: number) => {
      const row = checked.answers.requirements.find((one) => one.asked?.name === `${number}/0/`);
      assert.equal(row?.parts?.length, duration);
      return row!.parts!;
    };
    const resetPieceRates = (): void => {
      for (const counts of pieceRates) counts.fill(0);
    };
    const first = acceptStaged(passes.checkBase("lines", { ...input, prepared }));
    assert.deepEqual(rates, [2 * duration, 2 * duration]);
    assert.deepEqual(pieceRates[0], new Array<number>(duration).fill(2));
    assert.deepEqual(pieceRates[1], new Array<number>(duration).fill(2));
    rates.fill(0);
    resetPieceRates();
    assert.deepEqual(asked.splice(0), [0, 1, 2, 3]);
    assert.deepEqual(rigs.splice(0), [0, 1]);
    let last: AutoMovieKinematicsBaseChecking.ILast = { ...input, checked: first };
    for (const [step, now] of [changed, changed, pieces].entries()) {
      const next: AutoMovieKinematicsBaseChecking.IProps = { ...input, pieces: now };
      const checked = acceptStaged(passes.checkBase("lines", { ...next, prepared, last }));
      assert.equal(rates[1], 0);
      assert.deepEqual(pieceRates[1], new Array<number>(duration).fill(0));
      if (step === 1) {
        assert.equal(rates[0], 0);
        assert.deepEqual(pieceRates[0], new Array<number>(duration).fill(0));
      } else {
        assert.ok(rates[0]! >= 2);
        if (now === pieces) assert.equal(rates[0], 2);
        assert.deepEqual(pieceRates[0]!.slice(0, -1), new Array<number>(duration - 1).fill(0));
        assert.equal(pieceRates[0]![duration - 1], rates[0]);
      }
      rates.fill(0);
      resetPieceRates();
      assert.deepEqual(checked, acceptStaged(passes.checkBase("lines", next)));
      assert.deepEqual(asked.splice(0), step === 1 ? [] : [2]);
      assert.deepEqual(rigs.splice(0), step === 1 ? [] : [0]);
      assert.equal(parts(checked, 3), parts(last.checked, 3));
      const previous = parts(last.checked, 2);
      const current = parts(checked, 2);
      assert.deepEqual(current.flatMap((part, i) => part === previous[i] ? [] : [part.start]),
        step === 1 ? [] : [duration - 1]);
      assert.equal(current[duration - 1]!.faults.length > 0, now === changed);
      last = { ...next, checked };
    }
    assert.deepEqual(last.checked, first);
  }
});

test("work at a held boundary follows the side that the contact reads", () => {
  const rig = createBlockRig({
    id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1,
    sites: [{ id: "pad", frame: { ...TRIAL_ORIGIN, rotation: turnBy("z", 180) } }],
  });
  const hold = meetAt("holds", spanOf(atMoment("on"), atMoment("off")), TRIAL_WORLD, onBody("block", "pad"));
  const stage = (relation: typeof hold) => timeStaging({
    ...TRIAL_SETTING, id: "contact", end: atMoment("end"),
    bodies: [placeBody("block", rig)],
    statements: [
      momentAt("start", 0), momentAt("on", 1), momentAt("off", 2), momentAt("end", 3),
      relation,
    ],
  });
  const pieces = (from: number, held: number, to: number, normal = false): IAutoMovieResolvedPieces[] =>
    ([[from, 0], [0, held], [held, to]] as const).map(([a, b], start) => {
      const interval = { start, end: start + 1 };
      return {
        body: 0, interval, holder: -1, coordinates: [], still: new Float64Array(0),
        place: lineCurve("place", start, start + 1, normal ? [0, a, 0] : [a, 0, 0], normal ? [0, b, 0] : [b, 0, 0]),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      };
    });
  const { staging, schedule, reads, passes } = stage(hold);
  const base: AutoMovieKinematicsBaseChecking.IProps = {
    staging, schedule, reads, pieces: pieces(0, 0.02, 0.02), interval: { start: 0, end: 3 },
    masses: [], clearances: [], wanted: [], last: null,
  };
  const checked = acceptStaged(passes.checkBase("contact", base));
  assert.ok(checked.violations.some(({ statement }) => statement >= 0));
  const prepared = prepareCheck(base);
  const statements = prepared.statements.slice();
  let visits = 0;
  for (const [i, statement] of prepared.statements.entries())
    Object.defineProperty(statements, i, { get() { ++visits; return statement; } });
  const original = { ...base, prepared: { ...prepared, statements } };
  const first = findRequirements(original, keepAnswers(original), prepareHeldReads(original));
  assert.deepEqual(first, checked.answers.requirements);
  assert.equal(visits, statements.length);
  const last = { ...base, checked: { ...checked, answers: { ...checked.answers, requirements: first } } };
  const same = { ...original, last };
  visits = 0;
  const repeated = findRequirements(same, keepAnswers(same), prepareHeldReads(same));
  assert.deepEqual(repeated, first);
  assert.equal(visits, 0);
  const changed = {
    ...same, pieces: pieces(0, 0, 0),
    last: { ...last, checked: { ...checked, answers: { ...checked.answers, requirements: repeated } } },
  };
  const updated = findRequirements(changed, keepAnswers(changed), prepareHeldReads(changed));
  assert.ok(visits > 0 && visits < statements.length);
  const coldProps = { ...base, pieces: changed.pieces };
  assert.deepEqual(updated, findRequirements(coldProps, keepAnswers(coldProps), prepareHeldReads(coldProps)));
  const run = (input: AutoMovieKinematicsBaseChecking.IProps, now: IAutoMovieResolvedPieces[], last: AutoMovieKinematicsBaseChecking.ILast | null) => {
    let probes = 0;
    const { reads } = input;
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      ...input, pieces: now, last,
      reads: { ...reads, statements: reads.statements.map((one) => ({
        ...one, get ends() { ++probes; return one.ends; },
      })) },
    };
    const answers = findRequirements(props, keepAnswers(props), prepareHeldReads(props));
    return { answers, probes };
  };
  const counts = [];
  for (const now of [pieces(0, 0.02, 0.02), pieces(1, 0.02, 0.02), pieces(0, 0.02, 1), pieces(0, 0, 0)]) {
    const cold = run(base, now, null);
    const next = run(base, now, { ...base, checked });
    assert.deepEqual(next.answers, cold.answers);
    assert.ok(cold.probes > 0);
    counts.push(next.probes);
  }
  assert.ok(counts[3]! > 0);
  // A request for one second reads the right side here, and a touch speed
  // explicitly reads the incoming or outgoing motion outside the hold.
  const speed = { over: 0, speed: 0, speedTolerance: 0.001 };
  const anchored = { type: "kept", at: atMoment("start") } as const;
  const after = pieces(0, 0.02, 1, true);
  const before = pieces(1, 0.02, 0.02, true);
  for (const [relation, interval, now] of [
    [hold, { start: 2, end: 3 }, after],
    [{ ...hold, begin: speed }, base.interval, before],
    [{ ...hold, end: speed }, base.interval, after],
    [{ ...hold, hold: { y: anchored } }, base.interval, before],
  ] as const) {
    const { staging, schedule, reads } = stage(relation);
    const input = { ...base, staging, schedule, reads, interval, pieces: pieces(0, 0.02, 0.02, true) };
    const prior = acceptStaged(passes.checkBase("contact", input));
    const next = run(input, now, { ...input, checked: prior });
    assert.deepEqual(next.answers, run(input, now, null).answers);
    assert.ok(next.probes > 0);
  }
  // Without a piece on the inside, the only curve at the boundary wins.
  const missing = { ...base, pieces: base.pieces.slice(2) };
  const prior = acceptStaged(passes.checkBase("contact", missing));
  const changedPieces = pieces(0, 0.4, 1).slice(2);
  const edge = run(missing, changedPieces, { ...missing, checked: prior });
  assert.deepEqual(edge.answers, run(missing, changedPieces, null).answers);
  assert.ok(edge.probes > 0);
  assert.deepEqual(counts.slice(0, 3), [0, 0, 0]);

  // A shared preparation first needs the groups when it can use its
  // previous answers. The next reuse needs neither a scan nor a pose.
  let scans = 0;
  const measured = { ...reads, statements: reads.statements.map((one) => ({
    ...one, get ends() { ++scans; return one.ends; },
  })) };
  const input = { ...base, reads: measured };
  const ready = { ...input, prepared: prepareCheck(input) };
  assert.equal(scans, 0);
  let requirements = findRequirements(ready, keepAnswers(ready), prepareHeldReads(ready));
  assert.deepEqual(requirements, first);
  scans = 0;
  for (const expected of [measured.statements.length, 0]) {
    const previous = { ...input, checked: { ...checked, answers: { ...checked.answers, requirements } } };
    const next = { ...ready, last: previous };
    requirements = findRequirements(next, keepAnswers(next), prepareHeldReads(next));
    assert.deepEqual(requirements, first);
    assert.equal(scans, expected);
    scans = 0;
  }
});
