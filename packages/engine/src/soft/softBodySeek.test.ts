import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/** A 4 x 4 panel with gravity, drag, wind and floor contact live, capped at step 64. */
function seekable(): IAutoMovieSoftBodyDomain {
  return softPanel({
    columns: 4,
    rows: 4,
    origin: { x: -0.375, y: 0, z: 0 },
    overrides: {
      id: "seekable",
      solver: {
        fixedStepDuration: 0.015625,
        gravity: { x: 0, y: -8, z: 0 },
        drag: 0.75,
        iterations: 3,
        stiffness: { structural: 1, shear: 0.5, bend: 0.25 },
        referenceSpeed: 4,
        maxSteps: 64,
      },
      anchors: [
        { id: "hook", particle: 0, position: null },
        { id: "hem", particle: 3, position: null },
      ],
      states: [{ id: "gathered", anchors: [{ anchor: "hem", position: { x: -0.25, y: 0, z: 0 } }] }],
      colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -1.5 }],
      wind: { direction: { x: 0.5, y: 0, z: 1 }, acceleration: 1, gustAcceleration: 3, gustHz: 6 },
    },
  });
}

const DOMAIN: IAutoMovieSoftBodyDomain = seekable();
const DIGEST = AutoMovieEngineSoftBody.softBodyStateDigest;

/** Assert a task throws with every message fragment. */
function throwsWith(task: () => unknown, fragments: string[]): void {
  assert.throws(task, (error: unknown): boolean =>
    error instanceof Error && fragments.every((fragment: string): boolean => error.message.includes(fragment)),
  );
}

describe("AutoMovieEngineSoftBody absolute seek", () => {
  it("returns the same state for a step regardless of earlier requests and repeats bit-exactly", () => {
    const simulate = AutoMovieEngineSoftBody.prepareSimulateSoftBody(DOMAIN);
    const ascending: string[] = Array.from({ length: 17 }, (_, step: number): string => DIGEST(simulate(step)));
    assert.equal(new Set(ascending).size, ascending.length, "every step moves the state");
    for (const step of [13, 0, 7, 16, 2, 11, 4, 9, 15, 1, 6, 12, 3, 10, 5, 8, 14])
      assert.equal(DIGEST(simulate(step)), ascending[step]);
    assert.deepEqual(simulate(48), simulate(48));
  });

  it("makes a named state part of a solved state's identity", () => {
    const plain = AutoMovieEngineSoftBody.prepareSimulateSoftBody(DOMAIN)(48);
    const simulateGathered = AutoMovieEngineSoftBody.prepareSimulateSoftBody(DOMAIN, "gathered");
    const gathered = simulateGathered(48);
    assert.notEqual(DIGEST(gathered), DIGEST(plain));
    assert.equal(DIGEST(simulateGathered(48)), DIGEST(gathered));
    assert.deepEqual([gathered.state, plain.state], ["gathered", null]);
  });

  it("snaps a shot second down to its fixed step and holds negative time at zero", () => {
    const sample = AutoMovieEngineSoftBody.prepareSampleSoftBody(DOMAIN);
    const dt: number = DOMAIN.solver.fixedStepDuration;
    assert.deepEqual([dt * 9.75, dt * 10, -5, 0].map((t: number): number => sample(t).step), [9, 10, 0, 0]);
    assert.equal(DIGEST(sample(dt * 9.75)), DIGEST(AutoMovieEngineSoftBody.prepareSimulateSoftBody(DOMAIN)(9)));
    assert.equal(AutoMovieEngineSoftBody.prepareSampleSoftBody(DOMAIN, "gathered")(dt * 3).state, "gathered");
  });

  it("refuses an unreachable seek and names a solve that leaves binary64", () => {
    const simulate = AutoMovieEngineSoftBody.prepareSimulateSoftBody(DOMAIN);
    throwsWith(() => simulate(1.5), ["seekable", "non-negative integer"]);
    throwsWith(() => simulate(-1), ["non-negative integer"]);
    throwsWith(() => simulate(65), ["budget stops at 64"]);
    assert.equal(simulate(64).step, 64);
    throwsWith(() => AutoMovieEngineSoftBody.prepareSampleSoftBody(DOMAIN)(Infinity), ["budget stops at 64"]);
    throwsWith(() => AutoMovieEngineSoftBody.prepareSimulateSoftBody(DOMAIN, "shut")(1), [
      'does not declare a named state "shut"',
    ]);
    const runaway = softPanel({
      columns: 2,
      rows: 2,
      overrides: {
        id: "runaway",
        solver: { ...DOMAIN.solver, gravity: { x: 0, y: Number.NEGATIVE_INFINITY, z: 0 } },
        anchors: [],
        states: [],
        colliders: [],
        wind: null,
      },
    });
    throwsWith(() => AutoMovieEngineSoftBody.prepareSimulateSoftBody(runaway)(1), [
      'soft body "runaway" overflowed binary64 at step 1',
    ]);
  });
});

describe("AutoMovieEngineSoftBody named states", () => {
  const COLUMNS: number = 5;
  const ROWS: number = 5;
  // Alternate columns stand 1/16 m out: the out-of-plane asymmetry buckling needs.
  const pleat = (column: number): number => (column % 2 === 0 ? 0.0625 : 0);

  /** A pleated curtain on five track rings over a floor; "open" gathers the rings left. */
  function curtain(): IAutoMovieSoftBodyDomain {
    const rest: number[] = softPanel({ columns: COLUMNS, rows: ROWS, origin: { x: -0.5, y: 0, z: 0 } }).rest.slice();
    for (let particle: number = 0; particle < COLUMNS * ROWS; ++particle) rest[particle * 3 + 2] = pleat(particle % COLUMNS);
    return softPanel({
      columns: COLUMNS,
      rows: ROWS,
      origin: { x: -0.5, y: 0, z: 0 },
      overrides: {
        id: "curtain",
        rest,
        solver: {
          fixedStepDuration: 0.015625,
          gravity: { x: 0, y: -8, z: 0 },
          drag: 1,
          iterations: 4,
          stiffness: { structural: 1, shear: 0.5, bend: 0.25 },
          referenceSpeed: 4,
          maxSteps: 512,
        },
        anchors: Array.from({ length: COLUMNS }, (_, column: number) => ({
          id: `ring-${column}`,
          particle: column,
          position: null,
        })),
        states: [
          {
            id: "open",
            anchors: Array.from({ length: COLUMNS }, (_, column: number) => ({
              anchor: `ring-${column}`,
              position: { x: -0.5 + column * 0.0625, y: 0, z: pleat(column) },
            })),
          },
        ],
        colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -0.9375 }],
      },
    });
  }

  /** The hem's extent along one axis. */
  function hemSpan(positions: readonly number[], axis: 0 | 1 | 2): number {
    const values: number[] = Array.from(
      { length: COLUMNS },
      (_, column: number): number => positions[((ROWS - 1) * COLUMNS + column) * 3 + axis]!,
    );
    return Math.max(...values) - Math.min(...values);
  }

  it("holds every ring, sags and gathers the hem, and keeps it above the floor", () => {
    const domain = curtain();
    const closed = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(256);
    const open = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain, "open")(256);
    for (let column: number = 0; column < COLUMNS; ++column) {
      assert.deepEqual(closed.positions.slice(column * 3, column * 3 + 3), [-0.5 + column * 0.25, 0, pleat(column)]);
      assert.deepEqual(open.positions.slice(column * 3, column * 3 + 3), [-0.5 + column * 0.0625, 0, pleat(column)]);
    }
    const hemMiddleY: number = ((ROWS - 1) * COLUMNS + 2) * 3 + 1;
    assert.ok(closed.positions[hemMiddleY]! < -0.9 && open.positions[hemMiddleY]! < -0.9);
    // Position-based constraints approach inextensibility and report the residual.
    assert.ok(closed.maxStrain > 0 && closed.maxStrain < 0.1);
    // Drawing narrows the hem and pushes the fabric into deeper folds.
    assert.ok(hemSpan(open.positions, 0) < hemSpan(closed.positions, 0));
    assert.ok(hemSpan(closed.positions, 0) > 0.9);
    assert.ok(hemSpan(open.positions, 2) > 3 * hemSpan(closed.positions, 2));
    assert.ok(closed.positions.every((value: number, i: number): boolean => i % 3 !== 1 || value >= -0.9375));
    assert.ok(closed.contacts > 0);
    const unfloored = AutoMovieEngineSoftBody.prepareSimulateSoftBody({ ...domain, colliders: [] })(256);
    assert.ok(unfloored.positions.some((value: number, i: number): boolean => i % 3 === 1 && value < -0.9375));
    assert.deepEqual(AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain, "open")(256).positions, open.positions);
  });
});
