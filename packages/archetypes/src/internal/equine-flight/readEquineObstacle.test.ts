import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { archetypeTrajectoryPlan } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeTrajectoryPlan";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readEquineObstacle } from "./readEquineObstacle";

/** A leg along +X: yaw 90 turns +Z onto +X, from (2, 0.5, 0) at 4 m/s. */
const PLAN: AutoMovieArchetypeTrajectory.IPlan = archetypeTrajectoryPlan(
  (seconds: number) => ({ x: 2 + 4 * seconds, y: 0.5, z: 0 }),
  () => 90,
  5,
  4,
);
const SPAN: AutoMovieArchetypeTrajectory.ILegSpan = { from: 3, span: 12, fastest: 4 };
const FLAT: AutoMovieArchetypeQuadrupedFooting.IPlaneSlope = { x: 0, z: 0 };

function plane(id: string, x: readonly [number, number]): AutoMovieArchetypeQuadrupedFooting.IPlane {
  return { id, origin: { x: 0, y: 0, z: 0 }, x, z: [-3, 3], slope: FLAT };
}

describe("readEquineObstacle", (): void => {
  test("reads nothing without a footing", (): void => {
    assert.deepEqual(readEquineObstacle(PLAN, SPAN, undefined), []);
  });

  test("measures a crossing pole along the leg from its start and above the root", (): void => {
    // The leg starts at distance 3, at x = 2 + 3 = 5. A pole at x = 9 lies 4 m on.
    const [rail] = readEquineObstacle(PLAN, SPAN, {
      planes: [],
      poles: [{ id: "rail", from: { x: 9, y: 1.2, z: -1 }, to: { x: 9, y: 1.4, z: 1 }, radius: 0.1 }],
    });
    assert.ok(rail !== undefined);
    assert.ok(Math.abs(rail.from - 6.9) < 1e-12);
    assert.ok(Math.abs(rail.to - 7.1) < 1e-12);
    // The higher end plus the radius, above the root's height 0.5.
    assert.ok(Math.abs(rail.top - 1) < 1e-12);
  });

  test("widens an oblique pole's crossing by the secant of its angle", (): void => {
    const [rail] = readEquineObstacle(PLAN, SPAN, {
      planes: [],
      poles: [{ id: "rail", from: { x: 8, y: 1, z: -1 }, to: { x: 10, y: 1, z: 1 }, radius: 0.1 }],
    });
    assert.ok(rail !== undefined);
    assert.ok(Math.abs(rail.to - rail.from - 2 * 0.1 * Math.SQRT2) < 1e-12);
    assert.ok(Math.abs((rail.from + rail.to) / 2 - 7) < 1e-12);
  });

  test("skips poles along the leg, behind it, past it or beside its line", (): void => {
    const poles: AutoMovieArchetypeQuadrupedFooting.IPole[] = [
      { id: "along", from: { x: 6, y: 1, z: 0 }, to: { x: 8, y: 1, z: 0 }, radius: 0.1 },
      { id: "behind", from: { x: 4, y: 1, z: -1 }, to: { x: 4, y: 1, z: 1 }, radius: 0.1 },
      { id: "past", from: { x: 18, y: 1, z: -1 }, to: { x: 18, y: 1, z: 1 }, radius: 0.1 },
      { id: "beside", from: { x: 9, y: 1, z: 1 }, to: { x: 9, y: 1, z: 3 }, radius: 0.1 },
    ];
    assert.deepEqual(readEquineObstacle(PLAN, SPAN, { planes: [], poles }), []);
  });

  test("reads the gaps between planes as ditches of zero top, in leg order with the rails", (): void => {
    const obstacles = readEquineObstacle(PLAN, SPAN, {
      planes: [plane("a", [0, 8]), plane("b", [10, 11]), plane("c", [10.5, 13]), plane("d", [15, 30])],
      poles: [{ id: "rail", from: { x: 9, y: 1.4, z: -1 }, to: { x: 9, y: 1.4, z: 1 }, radius: 0.1 }],
    });
    // Covers from the leg start (x = 5): [0, 3], [5, 6], [5.5, 8], [10, 12] metres.
    const [first, rail, last] = obstacles;
    assert.equal(obstacles.length, 3);
    assert.deepEqual(first, { from: 6, to: 8, top: 0 });
    assert.ok(rail !== undefined && Math.abs(rail.from - 6.9) < 1e-12);
    assert.deepEqual(last, { from: 11, to: 13, top: 0 });
  });

  test("ignores a plane the leg's line never enters", (): void => {
    const off: AutoMovieArchetypeQuadrupedFooting.IPlane = {
      id: "off",
      origin: { x: 0, y: 0, z: 0 },
      x: [0, 30],
      z: [5, 6],
      slope: FLAT,
    };
    assert.deepEqual(
      readEquineObstacle(PLAN, SPAN, { planes: [plane("a", [0, 8]), off, plane("b", [12, 30])] }),
      [{ from: 6, to: 10, top: 0 }],
    );
  });
});
