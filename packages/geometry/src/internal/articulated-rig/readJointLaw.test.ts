import type { IAutoMovieRigCoordinate, IAutoMovieRigCouplingSum, IAutoMovieRigCouplingTable } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readJointLaw } from "./readJointLaw";
import { renameLaw } from "./renameLaw";
import { writeJointLaw } from "./writeJointLaw";

const joint = ({ of, axis }: IAutoMovieRigCoordinate): string | null => (axis === undefined ? of : null);
const sum: IAutoMovieRigCouplingSum = {
  type: "sum", id: "gear", range: { least: 0, most: 0 },
  terms: [{ coordinate: { of: "rack" }, factor: -2 }, { coordinate: { of: "pinion" }, factor: 1 }],
};
const table: IAutoMovieRigCouplingTable = {
  type: "table", id: "cam", leader: { of: "shaft" }, follower: { of: "valve" },
  rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 1 }, { leader: 180, follower: 0 }],
};

test("the first term of a sum of 0 follows the others by the ratio of their factors", (): void => {
  assert.deepEqual(readJointLaw(sum, joint), { id: "rack", reversible: true, terms: [{ id: "pinion", type: "ratio", ratio: 0.5 }] });
  const clutched = readJointLaw({ ...sum, terms: [sum.terms[0]!, {
    coordinate: { of: "engine" }, factor: 4, times: { of: "pedal" }, table: { rows: [{ at: 0, value: 0 }, { at: 1, value: 3 }] },
  }] }, joint);
  assert.deepEqual(clutched, { id: "rack", reversible: false, terms: [
    { id: "engine", times: "pedal", type: "table", table: [{ leader: 0, follower: 0 }, { leader: 1, follower: 6 }] },
  ] });
});

test("a follower leads back where one place of its leader gives each of its own, and nothing holds it", (): void => {
  assert.equal(readJointLaw({ ...sum, holds: { of: "rack" } }, joint)?.reversible, false);
  assert.equal(readJointLaw(table, joint)?.reversible, false);
  const rising = { ...table, rows: table.rows.slice(0, 2) };
  assert.equal(readJointLaw(rising, joint)?.reversible, true);
  assert.equal(readJointLaw({ ...rising, holds: true }, joint)?.reversible, false);
});

test("a pose follows no coupling that binds at times, leaves room, goes round or names an axis", (): void => {
  const at = { coordinate: { of: "latch" }, range: { least: 0, most: 1 } };
  for (const coupling of [
    { ...sum, while: [at] }, { ...sum, range: { least: -1, most: 0 } }, { ...sum, terms: [sum.terms[0]!] },
    { ...sum, terms: [{ coordinate: { of: "rack", axis: 0 as const }, factor: 1 }, sum.terms[1]!] },
    { ...table, repeats: true as const }, { ...table, while: [at] },
  ]) assert.equal(readJointLaw(coupling, joint), null);
});

test("a law is written as the coupling that it was read from", (): void => {
  for (const [coupling, written] of [
    [table, table],
    [sum, { ...sum, terms: [{ coordinate: { of: "rack" }, factor: 1 }, { coordinate: { of: "pinion" }, factor: -0.5 }] }],
  ] as const) assert.deepEqual(writeJointLaw(coupling.id, readJointLaw(coupling, joint)!, false), written);
  assert.deepEqual(writeJointLaw("cam", readJointLaw(table, joint)!, true), { ...table, holds: true });
});

test("a law takes other names, and is none where one of its joints has none", (): void => {
  const law = readJointLaw(sum, joint)!;
  assert.deepEqual(renameLaw(law, (id) => `car/${id}`), { ...law, id: "car/rack", terms: [{ id: "car/pinion", type: "ratio", ratio: 0.5 }] });
  assert.equal(renameLaw(law, (id) => (id === "pinion" ? undefined : id)), undefined);
});

test("counted sum terms require positive safe integer factors while uncounted signed factors stay legal", (): void => {
  const counted = readJointLaw({
    ...sum,
    terms: [
      { coordinate: { of: "rack" }, factor: 36, count: true },
      { coordinate: { of: "pinion" }, factor: 12, count: true },
    ],
  }, joint);
  assert.deepEqual(counted, {
    id: "rack",
    reversible: true,
    terms: [{ id: "pinion", type: "ratio", ratio: -12 / 36 }],
  });
  for (const badFactor of [-12, 0, 1.5, Infinity, Number.NaN]) {
    assert.equal(
      readJointLaw({
        ...sum,
        terms: [
          { coordinate: { of: "rack" }, factor: badFactor, count: true },
          { coordinate: { of: "pinion" }, factor: 12, count: true },
        ],
      }, joint),
      null,
    );
    assert.equal(
      readJointLaw({
        ...sum,
        terms: [
          { coordinate: { of: "rack" }, factor: 36, count: true },
          { coordinate: { of: "pinion" }, factor: badFactor, count: true },
        ],
      }, joint),
      null,
    );
  }
});
