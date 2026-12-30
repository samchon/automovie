import type { IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigCoupling } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawRig } from "../internal/test/drawRig";
import { refuseStaged } from "../internal/test/refuseStaged";

/** Four hinges from -40 to 40 degrees behind each other, the first of which may go round and round. */
const rig = (round: boolean = false): IAutoMovieRig => drawRig([-1, 0, 1, 2, 3], (link) => (round && link === 1 ? { range: null } : {}));
const admit = (couplings: readonly IAutoMovieRigCoupling[], own: IAutoMovieRig = rig()): ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =>
  AutoMovieKinematicsRigAdmission.admit({ rig: { ...own, couplings } });
const read = (couplings: readonly IAutoMovieRigCoupling[], own?: IAutoMovieRig): readonly IAutoMovieResolvedRig.ICoupling[] => acceptStaged(admit(couplings, own)).couplings;
const faults = (couplings: readonly IAutoMovieRigCoupling[], own?: IAutoMovieRig): readonly unknown[] =>
  refuseStaged(admit(couplings, own)).map(({ kind, segments }) => [kind, segments.slice(1).join(".")]);

type Table = Extract<IAutoMovieRigCoupling, { type: "table" }>;
type Sum = Extract<IAutoMovieRigCoupling, { type: "sum" }>;
const table: Table = { type: "table", id: "wheel", leader: { of: "j1" }, follower: { of: "j2" }, rows: [{ leader: -40, follower: 0 }, { leader: 40, follower: 30 }] };
const sum: Sum = { type: "sum", id: "lock", terms: [{ coordinate: { of: "j1" }, factor: 1 }], range: { least: 0, most: 0 } };
const inGear = (least: number, most: number): Pick<Table, "while"> => ({ while: [{ coordinate: { of: "j3" }, range: { least, most } }] });

test("a tie is read with what engages it, what it counts from and its one way", (): void => {
  const [lock, caught] = read([
    { ...sum, ...inGear(10, 20), at: "engaged" },
    { ...table, oneWay: { toward: "smaller", pitch: 5 } },
  ]);
  assert.deepEqual(lock, {
    type: "sum", coordinates: Int32Array.of(0), factors: Float64Array.of(1), least: 0, most: 0,
    while: [{ coordinate: 2, least: 10, most: 20 }], engaged: true,
  });
  assert.ok(caught?.type === "table");
  assert.deepEqual(caught.oneWay, { sign: -1, pitch: 5 });
  assert.equal(caught.while, undefined);
  assert.deepEqual(read([{ ...table, oneWay: { toward: "greater" } }]).map((one) => one.type === "table" && one.oneWay), [{ sign: 1, pitch: 0 }]);
});

test("two gears give one coordinate its value in turn, and two that always bind may not", (): void => {
  const other: Table = { ...table, id: "other", rows: [{ leader: -40, follower: 0 }, { leader: 40, follower: 10 }] };
  assert.equal(read([{ ...table, ...inGear(0, 1) }, { ...other, ...inGear(2, 3) }]).length, 2);
  assert.deepEqual(faults([table, other]), [["duplicate", "1.follower"]]);
  // Each may lead the other as long as they take turns.
  const back: Table = { ...table, id: "back", leader: { of: "j2" }, follower: { of: "j1" } };
  assert.equal(read([{ ...table, ...inGear(0, 1) }, { ...back, ...inGear(2, 3) }]).length, 2);
});

test("a table that repeats serves a leader without an end, and one that does not has to cover it", (): void => {
  const cam: Table = { ...table, rows: [{ leader: 0, follower: 0 }, { leader: 180, follower: 20 }, { leader: 360, follower: 0 }] };
  const [round] = read([{ ...cam, repeats: true }], rig(true));
  assert.ok(round?.type === "table" && round.repeats === true);
  assert.deepEqual(faults([cam], rig(true)), [["range", "0.rows"]]);
});

test("a term may read a table and be multiplied by another coordinate", (): void => {
  const terms: Sum["terms"] = [
    { coordinate: { of: "j1" }, factor: 2, table: { rows: [{ at: 0, value: 1 }, { at: 90, value: 0 }], repeats: true }, times: { of: "j3" } },
    { coordinate: { of: "j2" }, factor: -1 },
  ];
  const [blade] = read([{ ...sum, terms }]);
  assert.ok(blade?.type === "sum");
  assert.deepEqual(blade.tables, [{ rows: Float64Array.of(0, 1, 90, 0), repeats: true }, null]);
  assert.deepEqual(blade.times, Int32Array.of(2, -1));
  assert.deepEqual(read([{ ...sum, terms: terms.slice(1) }]).map((one) => Object.keys(one)), [["type", "coordinates", "factors", "least", "most"]]);
});

test("what counts from the value that it finds is never beyond reach, and what never binds is told", (): void => {
  const far: Sum = { ...sum, range: { least: 100, most: 120 } };
  assert.deepEqual(faults([far]), [["conflict", "0.range"]]);
  assert.ok(admit([{ ...far, at: "engaged" }]).success);
  assert.deepEqual(admit([{ ...sum, ...inGear(50, 60) }]).warnings?.map(({ segments }) => segments.slice(1).join(".")), ["0.while.0.range"]);
  assert.deepEqual(faults([{ ...sum, while: [] }]), [["missing", "0.while"]]);
  assert.deepEqual(faults([{ ...sum, oneWay: { toward: "greater", pitch: 0 } }]), [["range", "0.oneWay.pitch"]]);
});

test("counted sum terms require positive safe-integer factors while uncounted terms preserve signed factors", (): void => {
  const withFactor = (factor: number, count?: true): Sum => ({
    type: "sum",
    id: "ratio",
    terms: [
      { coordinate: { of: "j1" }, factor: -2.5 },
      { coordinate: { of: "j2" }, factor, ...(count ? { count } : {}) },
    ],
    range: { least: -100, most: 100 },
  });

  // Positive controls: count: true admits positive safe integers; absent count preserves signed/fractional factors.
  for (const good of [1, 2, 12, Number.MAX_SAFE_INTEGER]) {
    const [resolved] = read([withFactor(good, true)]);
    assert.ok(resolved?.type === "sum");
    assert.deepEqual([...resolved.factors], [-2.5, good]);
  }
  for (const signed of [-1, -0.25, 0.5, 3.75]) {
    const [resolved] = read([withFactor(signed)]);
    assert.ok(resolved?.type === "sum");
    assert.deepEqual([...resolved.factors], [-2.5, signed]);
  }

  // Negative controls: count: true rejects zero, negative, fractional, unsafe, infinite and NaN at terms[index].factor and mends cleanly.
  for (const bad of [0, -1, -3, 1.5, Number.MAX_SAFE_INTEGER + 1, Infinity, -Infinity, Number.NaN]) {
    const answer = admit([withFactor(bad, true)]);
    assert.equal(answer.success, false, `Expected failure for factor ${bad}`);
    assert.deepEqual(
      answer.errors.map(({ kind, segments }) => [kind, segments.slice(1).join(".")]),
      [["range", "0.terms.1.factor"]],
    );
    assert.ok(answer.value !== null);
    const reAdmitted = AutoMovieKinematicsRigAdmission.admit({ rig: answer.value.rig });
    assert.ok(reAdmitted.success);
  }
  // Uncounted zero factor still rejected at terms[index].factor.
  assert.deepEqual(faults([withFactor(0)]), [["range", "0.terms.1.factor"]]);
});
