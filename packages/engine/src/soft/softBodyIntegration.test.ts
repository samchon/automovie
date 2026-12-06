import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/** A panel's solver at dt = 1/64 with the given gravity, drag and iterations. */
function solver(gravity: number, drag: number, iterations: number): IAutoMovieSoftBodyDomain["solver"] {
  return {
    fixedStepDuration: 0.015625,
    gravity: { x: 0, y: gravity, z: 0 },
    drag,
    iterations,
    stiffness: { structural: 1, shear: 1, bend: 1 },
    referenceSpeed: 4,
    maxSteps: 512,
  };
}

/** Whether a state's coordinates other than y are bit-identical to rest and its y differs by `drop`. */
function fellBy(positions: readonly number[], rest: readonly number[], drop: number): boolean {
  return positions.every((value: number, i: number): boolean =>
    Object.is(value, i % 3 === 1 ? rest[i]! - drop : rest[i]),
  );
}

describe("AutoMovieEngineSoftBody.prepareSimulateSoftBody integration", () => {
  // A free 3 x 3 sheet falls rigidly, so every constraint stays satisfied
  // and the dyadic integrator is observable exactly.
  const sheet = (drag: number): IAutoMovieSoftBodyDomain =>
    softPanel({ columns: 3, rows: 3, overrides: { id: "sheet", solver: solver(-8, drag, 3) } });

  it("falls by the semi-implicit Euler closed form g dt^2 n(n+1)/2", () => {
    const domain = sheet(0);
    const fallen = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(8);
    assert.ok(fallen.velocities.every((value: number, i: number): boolean => Object.is(value, i % 3 === 1 ? -1 : 0)));
    assert.ok(fellBy(fallen.positions, domain.rest, 72 / 1024));
    assert.deepEqual([fallen.maxStrain, fallen.contacts, fallen.maxSpeed, fallen.time], [0, 0, 1, 8 / 64]);
  });

  it("slows a fall by implicit linear drag to its own closed form", () => {
    // dt k = 1 halves each step's gravity gain: v = dt g (1 - 2^-n) / 2.
    const domain = sheet(64);
    const settled = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(4);
    const speed: number = 0.125 * (1 - 1 / 16);
    const drop: number = (4 - 1 + 1 / 16) / 512;
    assert.ok(Object.is(settled.velocities[1], -speed));
    assert.ok(Object.is(settled.maxSpeed, speed));
    assert.ok(fellBy(settled.positions, domain.rest, drop));
    const undamped = sheet(0);
    assert.ok(drop < undamped.rest[1]! - AutoMovieEngineSoftBody.prepareSimulateSoftBody(undamped)(4).positions[1]!);
  });

  it("holds an undisturbed panel bit-exactly at rest, with null anchors at their own coordinates", () => {
    const domain = softPanel({
      columns: 4,
      rows: 3,
      overrides: {
        id: "still",
        solver: solver(0, 0, 4),
        anchors: [
          { id: "left", particle: 0, position: null },
          { id: "right", particle: 3, position: null },
        ],
      },
    });
    const settled = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(256);
    assert.deepEqual(settled.positions, domain.rest);
    assert.ok(settled.velocities.every((value: number): boolean => Object.is(value, 0)));
    assert.deepEqual([settled.maxStrain, settled.maxSpeed, settled.contacts], [0, 0, 0]);
    assert.equal(
      AutoMovieEngineSoftBody.softBodyStateDigest(settled),
      AutoMovieEngineSoftBody.softBodyStateDigest(AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(256)),
    );
    const anchored = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(1);
    assert.deepEqual(anchored.positions.slice(9, 12), domain.rest.slice(9, 12));

    // The same panel under the default gravity does move.
    const falling = AutoMovieEngineSoftBody.prepareSimulateSoftBody(
      softPanel({ columns: 4, rows: 3, overrides: { id: "falling", anchors: [{ id: "left", particle: 0, position: null }] } }),
    )(64);
    assert.ok(falling.positions[10]! < -0.5);
    assert.ok(falling.maxStrain > 0);
  });

  it("keeps a symmetric curtain an exact mirror image through contact and wind", () => {
    const columns: number = 5;
    const rows: number = 4;
    // The odd column count puts a particle on the mirror plane x = 0.
    const symmetric = (): IAutoMovieSoftBodyDomain =>
      softPanel({
        columns,
        rows,
        origin: { x: -0.5, y: 0, z: 0 },
        overrides: {
          id: "mirror",
          solver: { ...solver(-8, 0.5, 3), stiffness: { structural: 1, shear: 0.5, bend: 0.25 } },
          anchors: [
            { id: "hook-left", particle: 0, position: null },
            { id: "hook-right", particle: columns - 1, position: null },
          ],
          colliders: [
            { kind: "plane", id: "floor", normal: { x: 0, y: 2, z: 0 }, offset: -0.78125 },
            { kind: "sphere", id: "bolster", center: { x: 0, y: -1, z: 0 }, radius: 0.25 },
          ],
          wind: { direction: { x: 0, y: 0, z: 1 }, acceleration: 0.5, gustAcceleration: 2, gustHz: 4 },
        },
      });
    const reflected = (values: readonly number[]): boolean => {
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column) {
          const here: number = (row * columns + column) * 3;
          const there: number = (row * columns + (columns - 1 - column)) * 3;
          if (values[there] !== -values[here]! || values[there + 1] !== values[here + 1] || values[there + 2] !== values[here + 2])
            return false;
        }
      return true;
    };
    const solved = AutoMovieEngineSoftBody.prepareSimulateSoftBody(symmetric())(128);
    assert.ok(reflected(solved.positions));
    assert.ok(reflected(solved.velocities));
    for (let row: number = 0; row < rows; ++row) assert.ok(Object.is(solved.positions[(row * columns + 2) * 3], 0));
    assert.ok(solved.maxSpeed > 0 && solved.contacts > 0, "a live solve");

    const lopsided = symmetric();
    lopsided.anchors[1] = { id: "hook-right", particle: columns - 1, position: { x: 0.25, y: 0, z: 0 } };
    assert.ok(!reflected(AutoMovieEngineSoftBody.prepareSimulateSoftBody(lopsided)(128).positions));
  });
});

describe("AutoMovieEngineSoftBody draught", () => {
  /** A weightless two-particle strip pushed only by the declared draught. */
  const breeze = (wind: NonNullable<IAutoMovieSoftBodyDomain["wind"]>): IAutoMovieSoftBodyDomain =>
    softPanel({ columns: 1, rows: 2, overrides: { id: "streamer", solver: { ...solver(0, 0, 2), maxSteps: 256 }, wind } });
  const GUST = { direction: { x: 1, y: 0, z: 0 }, acceleration: 0, gustAcceleration: 2, gustHz: 4 };

  it("integrates a triangular gust to its closed form and normalizes the direction", () => {
    const gusting = breeze(GUST);
    const blown = AutoMovieEngineSoftBody.prepareSimulateSoftBody(gusting)(4);
    // Four steps of the 4 Hz triangle: v4 = 5/64, p4 = 15/4096.
    assert.ok(blown.velocities.every((value: number, i: number): boolean => Object.is(value, i % 3 === 0 ? 5 / 64 : 0)));
    assert.ok(
      blown.positions.every((value: number, i: number): boolean =>
        Object.is(value, i % 3 === 0 ? gusting.rest[i]! + 15 / 4096 : gusting.rest[i]),
      ),
    );
    assert.ok(Object.is(blown.maxStrain, 0));
    const scaled = AutoMovieEngineSoftBody.prepareSimulateSoftBody(breeze({ ...GUST, direction: { x: 2, y: 0, z: 0 } }))(4);
    assert.ok(Object.is(scaled.velocities[0], 5 / 64));
    assert.ok(Object.is(scaled.positions[0], blown.positions[0]));
    // By step 12 the signed gust has reversed.
    assert.ok(AutoMovieEngineSoftBody.prepareSimulateSoftBody(gusting)(12).velocities[0]! < blown.velocities[0]!);
  });

  it("holds a zero-frequency gust at its peak and moves nothing in still air", () => {
    const steady = breeze({ ...GUST, acceleration: 1, gustHz: 0 });
    const ramp = AutoMovieEngineSoftBody.prepareSimulateSoftBody(steady)(4);
    // Steady 1 plus full gust 2: a constant 3 m/s^2 ramp.
    assert.ok(Object.is(ramp.velocities[0], (3 * 4) / 64));
    assert.ok(Object.is(ramp.positions[0], steady.rest[0]! + (3 * (1 + 2 + 3 + 4)) / 4096));
    const still = AutoMovieEngineSoftBody.prepareSimulateSoftBody(
      softPanel({ columns: 1, rows: 2, overrides: { id: "still", solver: { ...solver(0, 0, 2), maxSteps: 256 } } }),
    )(4);
    assert.ok(still.velocities.every((value: number): boolean => Object.is(value, 0)));
  });
});

describe("AutoMovieEngineSoftBody.softBodyRestConfiguration", () => {
  it("publishes the configuration the solve starts from, including anchor and named-state poses", () => {
    const plain = softPanel({ columns: 4, rows: 3 });
    const gathered = softPanel({
      columns: 4,
      rows: 3,
      overrides: {
        id: "gathered",
        anchors: [{ id: "left", particle: 0, position: { x: 2, y: 1, z: 0 } }],
        states: [{ id: "drawn", anchors: [{ anchor: "left", position: { x: -3, y: 1, z: 0.5 } }] }],
      },
    });
    const start = (domain: IAutoMovieSoftBodyDomain, state?: string): number[] =>
      AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain, state)(0).positions;
    assert.deepEqual(AutoMovieEngineSoftBody.softBodyRestConfiguration(plain), start(plain));
    assert.deepEqual(AutoMovieEngineSoftBody.softBodyRestConfiguration(gathered), start(gathered));
    assert.deepEqual(AutoMovieEngineSoftBody.softBodyRestConfiguration(gathered, "drawn"), start(gathered, "drawn"));
    assert.equal(AutoMovieEngineSoftBody.softBodyRestConfiguration(gathered)[0], 2);
    assert.equal(AutoMovieEngineSoftBody.softBodyRestConfiguration(gathered, "drawn")[0], -3);
    assert.throws(() => AutoMovieEngineSoftBody.softBodyRestConfiguration(gathered, "shut"), {
      message: /does not declare a named state "shut"/,
    });
  });
});
