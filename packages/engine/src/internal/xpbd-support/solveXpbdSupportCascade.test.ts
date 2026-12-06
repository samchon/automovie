import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { solveXpbdSupportCascade } from "./solveXpbdSupportCascade";

interface IFootPoint {
  x: number;
  z: number;
}

interface IPressureCase {
  name: string;
  feet: readonly IFootPoint[];
  pressure: IFootPoint;
  expected: readonly number[];
}

const IMPULSE_TOLERANCE: number = 1e-6;
const RELAXED_TOLERANCE: number = 1e-4;
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FOUR_FEET: readonly IFootPoint[] = [
  { x: 0.1, z: 0.2 },
  { x: 0.1, z: -0.2 },
  { x: -0.1, z: 0.2 },
  { x: -0.1, z: -0.2 },
];
const TWO_FEET: readonly IFootPoint[] = [
  { x: -0.1, z: 0 },
  { x: 0.1, z: 0 },
];

const PRESSURE_CASES: readonly IPressureCase[] = [
  {
    name: "two contacts around a pressure target",
    feet: TWO_FEET,
    pressure: { x: 0.05, z: 0 },
    expected: [2.5, 7.5],
  },
  {
    name: "two contacts with the target at the edge",
    feet: TWO_FEET,
    pressure: { x: 0.1, z: 0 },
    expected: [0, 10],
  },
  {
    name: "four contacts around a pressure target",
    feet: FOUR_FEET,
    pressure: { x: 0.05, z: 0.05 },
    expected: [4.375, 3.125, 1.875, 0.625],
  },
  {
    name: "four contacts with the target at the edge",
    feet: FOUR_FEET,
    pressure: { x: 0.1, z: 0 },
    expected: [5, 5, 0, 0],
  },
];

describe("solveXpbdSupportCascade", () => {
  for (const fixture of PRESSURE_CASES)
    it(`balances ${fixture.name}`, () => {
      const { feet, pressure, expected } = fixture;
      const solution: number[] | null = solveXpbdSupportCascade({
        k: feet.map((_: IFootPoint, i: number): number[] =>
          feet.map((__: IFootPoint, j: number): number => (i === j ? 1 : 0)),
        ),
        u: feet.map((): number => 0),
        // A unit vertical force contributes the two horizontal moments about
        // the target at offsets (x - pressure.x, z - pressure.z).
        columns: feet.map(
          ({ x, z }): number[] => [0, 1, 0, pressure.z - z, x - pressure.x],
        ),
        target: [0, 10, 0, 0, 0],
        weights: [0.5, 0.02, 0.5, 15, 15],
        set: {
          rows: feet.map(
            ({ x, z }): AutoMovieEngineXpbdSupportRows.IRow => ({
              state: 0,
              point: { x, y: 0, z },
              direction: UP,
              velocity: 0,
            }),
          ),
          patches: [],
        },
        actuators: [],
        motion: [],
        warm: { first: [], second: [] },
      });

      assertImpulses(solution, expected, RELAXED_TOLERANCE);
    });

  it("adds no normal impulse when the earlier impact exhausted its bound", () => {
    for (const target of [0, 2]) {
      const result: number[] | null = boundedSupport(3, 0, target, 0);
      assert(result !== null);
      assert(Math.abs(result[0]!) <= IMPULSE_TOLERANCE);
    }
  });

  it("limits a support request to the normal cap and its friction cone", () => {
    const result: number[] | null = boundedSupport(0, 4, 8, 10);
    assert(result !== null);
    assertImpulses(result.slice(0, 2), [4, 2], IMPULSE_TOLERANCE);
  });

  it("allocates two actuators by the primary sum and the secondary difference", () => {
    const result: number[] | null = sharedSupport(0, 100);
    assert(result !== null);
    assertImpulses([result[0]!, result[3]!, result[4]!], [5, 3, 2], IMPULSE_TOLERANCE);
  });

  it("relaxes an infeasible hold without pulling the floor", () => {
    const result: number[] | null = sharedSupport(10, 2);
    assert(result !== null);
    assertImpulses([result[0]!, result[3]!, result[4]!], [0, 2, 2], RELAXED_TOLERANCE);
  });
});

function boundedSupport(
  given: number,
  bound: number,
  targetNormal: number,
  targetTangent: number,
): number[] | null {
  return solveXpbdSupportCascade({
    k: [
      [1, 0, 0, -1, 0, 0],
      [0, 1, 0, 0, -1, 0],
      [0, 0, 1, 0, 0, -1],
    ],
    u: [0, 0, 0],
    columns: forceColumns(3),
    target: [targetTangent, targetNormal, 0],
    set: patch(0.5, given),
    actuators: actuators(3, 100),
    motion: [],
    bounds: [{ rows: [0], impulse: bound }],
    warm: { first: [], second: [] },
  });
}

function sharedSupport(gap: number, cap: number): number[] | null {
  return solveXpbdSupportCascade({
    k: [
      [1, 0, 0, -1, -1],
      [0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0],
    ],
    u: [gap, 0, 0],
    columns: forceColumns(2),
    target: [0, 5, 0],
    set: patch(1, 0),
    actuators: actuators(2, cap),
    motion: [{ weights: [0, 0, 0, 1, -1], value: 1 }],
    warm: { first: [], second: [] },
  });
}

function patch(friction: number, prior: number): AutoMovieEngineXpbdSupportRows.ISet {
  return {
    rows: [
      { state: 0, point: ORIGIN, direction: UP, velocity: 0, lower: -prior },
      { state: 0, point: ORIGIN, direction: { x: 1, y: 0, z: 0 }, velocity: 0 },
      { state: 0, point: ORIGIN, direction: { x: 0, y: 0, z: 1 }, velocity: 0 },
    ],
    patches: [
      {
        friction,
        normal: prior,
        prior: { first: 0, second: 0 },
        normals: [0],
        tangents: [1, 2],
      },
    ],
  };
}

function actuators(
  count: number,
  cap: number,
): AutoMovieEngineXpbdArticulation.IActuator[] {
  return Array.from(
    { length: count },
    (_: unknown, edge: number): AutoMovieEngineXpbdArticulation.IActuator => ({
      edge,
      axis: 0,
      cap,
      reverse: cap,
    }),
  );
}

function forceColumns(actuatorCount: number): number[][] {
  return [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, 1],
    ...Array.from({ length: actuatorCount }, (): number[] => [0, 0, 0]),
  ];
}

function assertImpulses(
  actual: readonly number[] | null,
  expected: readonly number[],
  tolerance: number,
): void {
  assert(actual !== null);
  assert.equal(actual.length, expected.length);
  for (const [i, target] of expected.entries())
    assert(Math.abs(actual[i]! - target) <= tolerance, `row ${i}: ${actual[i]} versus ${target}`);
}
