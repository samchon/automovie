import type {
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { relateBodies } from "../test/relateBodies";
import { standBodies } from "../test/standBodies";
import { createBlockRig } from "../test/trial/createBlockRig";
import { prepareRelationLoads } from "./prepareRelationLoads";
import { readRelationLoads } from "./readRelationLoads";

const TWO_KG_RIG: IAutoMovieRig = createBlockRig({
  id: "weight",
  mass: 2,
  half: { x: 0.1, y: 0.1, z: 0.1 },
  sites: [],
});

function buildDisjointMotion(count: number) {
  const groundAt = (x: number) => ({
    type: "fixed" as const,
    body: 0,
    link: 0,
    site: -1,
    transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const boxFrame = {
    type: "fixed" as const,
    body: 1,
    link: 0,
    site: -1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const relations = Array.from({ length: count }, (_, i) => ({
    id: `hold-${i}`,
    a: groundAt(i),
    b: boxFrame,
    lead: 1,
    from: 2 * i,
    to: 2 * i + 1,
  }));
  const { staging, schedule } = relateBodies({
    end: 2 * count + 1,
    bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: TWO_KG_RIG }],
    relations,
  });
  const motion: IAutoMovieStagedMotion = acceptStaged(
    AutoMovieKinematicsMotionWriting.write({
      staging,
      schedule,
      pieces: standBodies({ staging, schedule }),
      loose: [],
      events: [],
    }),
  );
  return { staging, schedule, motion };
}

test("the occurrence index distinguishes pass numbers and keeps the first duplicate", () => {
  const { staging, schedule, motion } = buildDisjointMotion(3);
  const addresses = [9, 2, 9].map((pass) => ({ path: ["a/b", "hold"], passes: [pass] }));
  const props = {
    staging: { ...staging, statements: staging.statements.map((one, i) => ({ ...one, address: addresses[i]! })) },
    schedule,
    motion: { ...motion, relations: motion.relations.map((one, i) => ({ ...one, statement: addresses[i]! })) },
  };
  const reader = AutoMovieKinematicsLoadReading.prepare(props, "occurrences");
  for (const second of [4.5, 2.5, 0.5, 4.5])
    assert.deepEqual(reader.read(second, "right"), readRelationLoads({ ...props, second, side: "right" }));
  assert.ok(reader.index);
  // One-based statement slots distinguish an uncached zero from the first statement.
  assert.deepEqual([...reader.index.slice(-3)], [1, 2, 1]);
});

test("successive holds of the same pair switch exactly at the 0.55 s boundary", () => {
  const frame = (body: number) => ({
    type: "fixed" as const, body, link: 0, site: -1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const { staging, schedule } = relateBodies({
    end: 2, bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: TWO_KG_RIG }],
    relations: [
      { id: "first", a: frame(0), b: frame(1), lead: 1, from: 0, to: 0.55 },
      { id: "second", a: frame(0), b: frame(1), lead: 1, from: 0.55, to: 1 },
    ],
  });
  const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({
    staging, schedule, pieces: standBodies({ staging, schedule }), loose: [], events: [],
  }));
  const props = { staging, schedule, motion };
  const reader = AutoMovieKinematicsLoadReading.prepare(props);
  for (const [second, side, slot] of [
    [0.15, "right", 0], [0.55, "left", 0], [0.55, "right", 1], [0.85, "right", 1],
    [1, "left", 1], [1, "right", -1], [0.55, "left", 0],
  ] as const) {
    const row = reader.read(second, side);
    assert.deepEqual(row, AutoMovieKinematicsLoadReading.read({ ...props, second, side }));
    assert.deepEqual(row.flatMap((load, i) => load ? [i] : []), slot === -1 ? [] : [slot]);
    if (slot !== -1) {
      const answer = row[slot];
      assert.ok(answer?.type === "loaded");
      assert.ok(Math.abs(answer.force.y - 19.62) < 1e-6);
    }
  }
});

test.each([16, 32])("%i repeated holds keep sparse relation slots and independent sided answers", (count) => {
  const props = buildDisjointMotion(count);
  const reader = AutoMovieKinematicsLoadReading.prepare(props);
  for (const index of [0, count - 1, 1, 0]) {
    const second = 2 * index + 1;
    const left = reader.read(second, "left");
    const loaded = left[index];
    assert.ok(loaded?.type === "loaded");
    assert.equal(left.length, count);
    assert.deepEqual(left.flatMap((entry, i) => entry === null ? [] : [i]), [index]);
    assert.ok(Math.abs(loaded.force.y - 19.62) < 1e-6);
    const warm = reader.read(second - 0.5, "right")[index];
    assert.ok(warm?.type === "loaded");
    for (const key of ["force", "point", "moment"] as const) assert.notEqual(warm[key], loaded[key]);
    assert.deepEqual(warm, loaded);
    assert.deepEqual(reader.read(second, "right"), Array(count).fill(null));
    assert.deepEqual(left, AutoMovieKinematicsLoadReading.read({ ...props, second, side: "left" }));
  }
});

describe("Relation load preparation lazy occurrence and inactive-load work bounds (#8535)", (): void => {
  test.each([16, 32])("resolves only active relation occurrences among %i disjoint relations on reader and instant reads", (count): void => {
    const base = buildDisjointMotion(count);

    // Observe statement-address reads on each relation in motion.relations without any global hook.
    const makeObserved = () => {
      const statementReads = new Int32Array(count);
      const relations = base.motion.relations.map((rel, idx) => {
        const rawStmt = rel.statement;
        return {
          ...rel,
          get statement() {
            ++statementReads[idx]!;
            return rawStmt;
          },
        };
      });
      return { props: { ...base, motion: { ...base.motion, relations } }, statementReads };
    };

    const indexed = makeObserved();
    const reader = AutoMovieKinematicsLoadReading.prepare(indexed.props, "occurrences");
    const index = reader.index;
    assert.ok(index && Object.keys(reader).includes("index"));
    assert.equal(index.byteLength, 4 * (count + base.staging.statements.length));
    assert.ok(reader.read(1.5, "right").every((row) => row === null));
    assert.ok(index.every((slot) => slot === 0));
    assert.ok(indexed.statementReads.every((reads) => reads === 0));
    for (const slot of [count - 1, 0, count - 1]) {
      for (const [second, side] of [[2 * slot, "right"], [2 * slot + 1, "left"], [2 * slot + 1, "right"]] as const) {
        const loads = reader.read(second, side);
        assert.deepEqual(loads, readRelationLoads({ ...base, second, side }));
        assert.equal(indexed.statementReads[slot], 1);
        assert.equal(reader.index, index);
      }
    }
    assert.ok(indexed.statementReads.slice(1, -1).every((reads) => reads === 0));

    // 1. All-inactive instant before any active query: zero staging/body/gravity/tolerance/statement reads.
    let stagingStatements = 0;
    let gravityReads = 0;
    let toleranceReads = 0;
    const coldObs = makeObserved();
    const coldReader = prepareRelationLoads({
      ...coldObs.props,
      staging: {
        ...base.staging,
        get statements() { ++stagingStatements; return base.staging.statements; },
        staging: {
          ...base.staging.staging,
          get gravity() { ++gravityReads; return base.staging.staging.gravity; },
          get tolerance() { ++toleranceReads; return base.staging.staging.tolerance; },
        },
      },
    });
    const inactive = coldReader.read(1.5, "right");
    assert.equal(inactive.length, count);
    assert.ok(inactive.every((entry) => entry === null));
    assert.deepEqual([stagingStatements, gravityReads, toleranceReads], [0, 0, 0]);
    for (let i = 0; i < count; ++i) assert.equal(coldObs.statementReads[i], 0);

    // 2. Single active relation (index 0 on [0, 1]) via reusable reader:
    // 2 kg body gives exact 19.62 N when active, null on inactive side at boundary t=1 ("right"),
    // and resolves ONLY relation 0's statement (0 statement reads on all count - 1 inactive relations).
    const active = coldReader.read(0.5, "right");
    assert.ok(active[0]?.type === "loaded");
    assert.ok(Math.abs(active[0].force.y - 2 * 9.81) < 1e-6);
    for (let i = 1; i < count; ++i) {
      assert.equal(active[i], null);
      assert.equal(coldObs.statementReads[i], 0, `inactive relation ${i} must not resolve its statement`);
    }
    assert.ok(coldObs.statementReads[0]! >= 1);

    // Dynamic side boundary check: left side of t=1 is active (19.62 N), right side of t=1 is inactive (null).
    const atLeft = coldReader.read(1, "left");
    const atRight = coldReader.read(1, "right");
    assert.ok(atLeft[0]?.type === "loaded" && Math.abs(atLeft[0].force.y - 2 * 9.81) < 1e-6);
    assert.equal(atRight[0], null);
    for (let i = 1; i < count; ++i) assert.equal(coldObs.statementReads[i], 0);

    // Positive control: querying relation 1's active window [2, 3] resolves relation 1 and keeps 2..count-1 untouched.
    const secondActive = coldReader.read(2.5, "right");
    assert.ok(secondActive[1]?.type === "loaded" && Math.abs(secondActive[1].force.y - 2 * 9.81) < 1e-6);
    assert.ok(coldObs.statementReads[1]! >= 1);
    for (let i = 2; i < count; ++i)
      assert.equal(coldObs.statementReads[i], 0, `inactive relation ${i} must stay untouched`);

    // 3. One-shot readRelationLoads ("instant") on 1 active relation out of count:
    // resolves only relation 0 and touches zero inactive relation statements.
    const instantObs = makeObserved();
    const single = readRelationLoads({ ...instantObs.props, second: 0.5, side: "right" });
    assert.ok(single[0]?.type === "loaded" && Math.abs(single[0].force.y - 2 * 9.81) < 1e-6);
    assert.ok(instantObs.statementReads[0]! >= 1);
    for (let i = 1; i < count; ++i)
      assert.equal(instantObs.statementReads[i], 0, `instant read must skip inactive relation ${i}`);
  });

  test("distinguishes empty relations, inactive instants and unresolved active occurrences cleanly", (): void => {
    const emptyBase = buildDisjointMotion(0);
    let stmtReads = 0;
    const emptyReader = prepareRelationLoads({
      ...emptyBase,
      staging: {
        ...emptyBase.staging,
        get statements(): readonly (typeof emptyBase.staging.statements)[number][] {
          ++stmtReads;
          return emptyBase.staging.statements;
        },
      },
    });
    const firstEmpty = emptyReader.read(0.5, "right");
    const secondEmpty = emptyReader.read(0.5, "right");
    assert.deepEqual(firstEmpty, []);
    assert.notEqual(firstEmpty, secondEmpty);
    assert.equal(stmtReads, 0);

    // Unresolved active occurrence names the missing statement without resolving inactive siblings.
    const two = buildDisjointMotion(2);
    let siblingReads = 0;
    const missingAddr = { path: ["missing-rel"], passes: [2] };
    const relations = [
      { ...two.motion.relations[0]!, statement: missingAddr },
      {
        ...two.motion.relations[1]!,
        get statement() {
          ++siblingReads;
          return two.motion.relations[1]!.statement;
        },
      },
    ];
    const reader = prepareRelationLoads({ ...two, motion: { ...two.motion, relations } });
    assert.deepEqual(reader.read(0.5, "right"), [
      { type: "unknown", missing: "staging relation missing-rel#2" },
      null,
    ]);
    assert.equal(siblingReads, 0);
    assert.deepEqual(reader.read(1.5, "right"), [null, null]);
    assert.equal(siblingReads, 0);
    const _: readonly IAutoMovieStagingStatement[] = two.staging.staging.statements;
    assert.ok(Array.isArray(_));
  });
});
