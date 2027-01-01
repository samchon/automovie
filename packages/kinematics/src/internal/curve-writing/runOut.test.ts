import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve, IAutoMovieStagingAddition } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sumPieces } from "../motion-addition/sumPieces";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { countRootReads } from "../test/trial/countRootReads";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { chainCurves } from "./chainCurves";
import { lineCurve } from "./lineCurve";
import { runOut } from "./runOut";
import { standCurve } from "./standCurve";

test.each([-1, 1])("a cut brakes the sum of the joint and its correction in direction %d", (sign) => {
  const cut = 0.55;
  const end = 1.5;
  const limit = 10800;
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "brake", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["hinge"], { acceleration: limit }), {}, true)],
    statements: [momentAt("begin", 0), momentAt("cut", cut), momentAt("end", end)],
  });
  const piece = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
    body: 0, holder: -1, interval: { start: curve.times[0]!, end: curve.times.at(-1)! },
    place: null, attitude: null, coordinates: [curve], still: new Float64Array(1),
  });
  // An even brake uses all the acceleration. Fading the residual rate
  // from the cut would add 4 * 8 / (end - cut) to its magnitude.
  const h = 1 / 128;
  const stop = cut + h;
  const speed = sign * limit * h;
  const rest = speed * h / 2;
  const base: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(cut, stop, end),
    coefficients: Float64Array.of(0, speed, -sign * limit / 2, 0, rest, 0, 0, 0),
  };
  const incoming = (v: number) => piece(lineCurve("scalar", 0, cut, [-v * cut], [0]));
  const result = runOut(timed, {
    pieces: [incoming(speed + sign * 8)], corrections: [incoming(sign * 8)], raised: [],
  }, new Set([0]), cut, [piece(base)], []);
  assert.equal(result.length, 1);
  const correction = result[0]!.coordinates[0]!;
  assert.deepEqual([...correction.times], [cut, stop, end]);
  for (const i of [0, 1]) {
    const at = 4 * i;
    const duration = base.times[i + 1]! - base.times[i]!;
    const combined = (order: number) => base.coefficients[at + order]! + correction.coefficients[at + order]!;
    for (const t of [0, duration])
      assert.ok(Math.abs(2 * combined(2) + 6 * t * combined(3)) <= limit);
    const value = combined(0) + duration * (combined(1) + duration * (combined(2) + duration * combined(3)));
    const rate = combined(1) + duration * (2 * combined(2) + 3 * duration * combined(3));
    assert.ok(Math.abs(value - (i === 0 ? rest + sign * 8 * h : rest)) <= 1e-12);
    assert.ok(Math.abs(rate - (i === 0 ? sign * 8 : 0)) <= 1e-12);
    assert.ok(Math.abs(combined(0) - (i === 0 ? 0 : rest + sign * 8 * h)) <= 1e-12);
    assert.ok(Math.abs(combined(1) - (i === 0 ? speed + sign * 8 : sign * 8)) <= 1e-12);
  }
});

test("a continuing addition carries the played value and rate once until its next key", () => {
  const layer = (id: string, from: string): IAutoMovieStagingAddition => ({
    type: "addition", id, during: spanOf(atMoment(from), atMoment("end")), ramp: 0,
    on: [{ type: "coordinate", coordinate: { body: "row", of: "hinge", axis: "turn" }, factor: 1 }],
    law: { type: "keys", curve: { keys: [
      { at: atMoment("cut"), value: 2 }, { at: atMoment("next"), value: 3 },
    ] } },
  });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "layers", end: atMoment("end"),
    bodies: [placeBody("row", createRowRig("row", ["hinge"]), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("cut", 1), momentAt("next", 2), momentAt("end", 3),
      layer("ongoing", "begin"), layer("new", "cut"),
      { type: "group", id: "short", until: atMoment("cut"), statements: [layer("stopped", "begin")] },
    ],
  });
  const piece = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
    body: 0, holder: -1, interval: { start: curve.times[0]!, end: curve.times.at(-1)! },
    place: null, attitude: null, coordinates: [curve], still: new Float64Array(1),
  });
  const member = (id: string, curve: IAutoMovieStagedCurve) => {
    const statement = timed.staging.statements.findIndex((one) => one.statement.id === id);
    assert.ok(statement >= 0);
    return { statement, body: 0, coordinate: 0, curve };
  };
  const resumed = lineCurve("scalar", 0, 3, [1], [4]);
  const continuing = member("ongoing", resumed);
  const incoming = lineCurve("scalar", 0, 1, [2], [5]);
  const onward = lineCurve("scalar", 1, 3, [9], [5]);
  const starting = member("new", onward);
  const stopped = member("stopped", incoming);
  const resume = (before: IAutoMovieStagedCurve, after: IAutoMovieStagedCurve, ...parts: typeof continuing[]) =>
    runOut(timed, { pieces: [piece(before)], corrections: [], raised: [] }, new Set([0]), 1, [piece(after)], parts);
  const unchanged = lineCurve("scalar", 0, 1, [1], [2]);
  assert.deepEqual(resume(unchanged, resumed, continuing), []);
  assert.deepEqual(resume(incoming, onward, starting), []);
  assert.deepEqual(resume(unchanged, chainCurves([unchanged, onward]), continuing, starting), []);
  const sample = (curve: IAutoMovieStagedCurve, second: number, side: "left" | "right") => {
    const value = new Float64Array(1);
    const rate = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate, 0);
    return [value[0], rate[0]];
  };
  for (const parts of [[continuing], [stopped], [continuing, stopped], [stopped, continuing]]) {
    const additions = resume(incoming, resumed, ...parts);
    assert.equal(additions.length, 1);
    assert.deepEqual(additions[0]!.interval, { start: 1, end: 2 });
    const correction = additions[0]!.coordinates[0]!;
    assert.deepEqual(sample(correction, 1, "right"), [3, 2]);
    assert.deepEqual(sample(correction, 2, "left"), [0, 0]);
  }
  // The cancelled term still contributes on the left of the new sum.
  // Subtracting that side would lose its value and its speed together.
  for (const parts of [[continuing, stopped], [stopped, continuing]]) {
    const sum = sumPieces(parts.map(({ curve }) => curve), [0, 1, 2, 3]);
    assert.deepEqual(sample(sum, 1, "left"), [7, 4]);
    assert.deepEqual(sample(sum, 1, "right"), [2, 1]);
    const additions = resume(lineCurve("scalar", 0, 1, [3], [7]), sum, ...parts);
    assert.equal(additions.length, 1);
    const correction = additions[0]!.coordinates[0]!;
    assert.deepEqual(sample(correction, 1, "right"), [5, 3]);
    assert.deepEqual(sample(correction, 2, "left"), [0, 0]);
  }
  for (const [start, end, difference] of [[4, 5, [3, 0]], [-1, 2, [0, 2]]] as const) {
    const before = lineCurve("scalar", 0, 1, [start], [end]);
    const additions = resume(before, resumed, continuing);
    assert.equal(additions.length, 1);
    const correction = additions[0]!.coordinates[0]!;
    assert.deepEqual(sample(correction, 1, "right"), difference);
    assert.deepEqual(sample(correction, 2, "left"), [0, 0]);
  }
});

test.each([10, 20])("a cut reads the played prefix of %d bodies once each", (count): void => {
  const block = createBlockRig({ id: "box", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "row", end: atMoment("end"),
    bodies: Array.from({ length: count }, (_, index) => placeBody(`box${index}`, block, {}, true)),
    statements: [momentAt("begin", 0), momentAt("cut", 1), momentAt("end", 2)],
  });
  const interval = { start: 0, end: 1 };
  const pieces = timed.staging.bodies.map((_, body) => ({
    body, holder: -1, interval, coordinates: [], still: new Float64Array(0),
    place: lineCurve("place", 0, 1, [0, 0, 0], [body + 1, 0, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  }));
  const all = new Set(pieces.keys());
  const resume = (prefix: readonly IAutoMovieResolvedPieces[]) =>
    runOut(timed, { pieces: prefix, corrections: [], raised: [] }, all, 1, [], []);
  let visits = 0;
  const read = pieces.map((one) => ({ ...one, get body(): number { ++visits; return one.body; } }));
  const result = resume(read);
  assert.deepEqual(result, resume(pieces));
  assert.deepEqual(result.map(({ body }) => body), [...all]);
  assert.equal(visits, pieces.length);
  const duplicate = { ...pieces[0]!, place: pieces[1]!.place };
  assert.deepEqual(resume([pieces[0]!, duplicate, ...pieces.slice(1).reverse()]), result);
});

test.each([true, false])("a cut only prepares roots with a played prefix (prefix %s)", (prefix): void => {
  const block = createBlockRig({ id: "crate", mass: 2, half: { x: 0.2, y: 0.1, z: 0.3 }, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "carry", end: atMoment("end"),
    bodies: [placeBody("free", block), placeBody("fixed", block, {}, true)],
    statements: [momentAt("begin", 0), momentAt("cut", 1), momentAt("end", 2)],
  });
  const interval = { start: 0, end: 1 };
  const pieces: readonly IAutoMovieResolvedPieces[] = prefix ? [0, 1].map((body) => ({
    body, holder: -1, interval, coordinates: [], still: new Float64Array(0),
    place: lineCurve("place", 0, 1, [0, 0, 0], [1, 0, 0]),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  })) : [];
  const { value, reads, once } = countRootReads(timed, (input) =>
    runOut(input, { pieces, corrections: [], raised: [] }, new Set([0, 1]), 1, [], []));
  // Only the fixed root brakes. The mass takes the free one over at the cut.
  assert.deepEqual(value.map(({ body }) => body), prefix ? [1] : []);
  assert.ok(once > 0);
  assert.equal(reads, prefix ? once : 0);
});
