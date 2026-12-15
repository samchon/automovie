import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceLaw,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import type { AutoMovieCoreSolidTraceSolve } from "../../geometry/AutoMovieCoreSolidTraceSolve";
import { AutoMovieCoreViewAxis } from "../../geometry/AutoMovieCoreViewAxis";
import { AutoMovieCoreViewLoft } from "../../geometry/AutoMovieCoreViewLoft";
import { AutoMovieCoreViewSection } from "../../geometry/AutoMovieCoreViewSection";
import { solidBodyMergeReverses } from "../solid-body/solidBodyMergeReverses";
import { probeSolidMeshCorridor } from "../solid-chart-mesh/probeSolidMeshCorridor";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { solidTraceSolveSolveOn } from "./solidTraceSolveSolveOn";

function cylinderSurface(
  name: string,
  origin: [number, number, number],
  uAxis: [number, number, number],
  vAxis: [number, number, number],
  radius: number,
): IAutoMovieSolidSurface {
  const stations: number[] = [-20, 0, 20];
  const makeOutline = (tag: string, value: number): {
    knots: { site: string; station: number; value: number }[];
  } => ({
    knots: stations.map(
      (
        station: number,
        i: number,
      ): { site: string; station: number; value: number } => ({
        site: `${tag}.${i}`,
        station,
        value,
      }),
    ),
  });
  const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create({
    name,
    axis: AutoMovieCoreViewAxis.straight(origin, uAxis, vAxis),
    stations,
    front: {
      positive: makeOutline("fp", radius),
      negative: makeOutline("fn", -radius),
    },
    side: {
      positive: makeOutline("sp", radius),
      negative: makeOutline("sn", -radius),
    },
    fullness: {
      kind: "shoulder",
      shoulder: makeOutline("s", AutoMovieCoreViewSection.ELLIPSE),
    },
    order: 12,
    samples: 24,
  });
  assert.ok(loft.surface !== null);
  return loft.surface;
}

describe("solid trace D1 and corridor pruning parity", (): void => {
  test("solidTraceSolveSolveOn D1 fast path matches D2 observation path bitwise", (): void => {
    const hostSurface: IAutoMovieSolidSurface = cylinderSurface(
      "host",
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      10,
    );
    const partSurface: IAutoMovieSolidSurface = cylinderSurface(
      "part",
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
      5,
    );
    const atlas: IAutoMovieSolidAtlas = {
      name: "host-atlas",
      faces: [hostSurface],
      kept: (): { success: true; value: boolean } => ({
        success: true,
        value: true,
      }),
      across: (): { success: true; value: null } => ({
        success: true,
        value: null,
      }),
    };
    const law: IAutoMovieSolidTraceLaw.ILaw = {
      g: (_p: readonly [number, number, number], phi: number, t: number): number =>
        phi - t,
      grad: (): [[number, number, number], number] => [[0, 0, 0], 1],
      gt: (): number => -1,
      extra: (): number => 0,
      angle: (p: readonly [number, number, number]): number =>
        Math.atan2(p[2], p[0]),
    };
    const t: number = 0.6;
    const guess: [number, number, number, number] = [9.0, 0.55, 4.0, 0.3];
    const fast: IAutoMovieSolidIntersection.IPoint | null =
      solidTraceSolveSolveOn(partSurface, atlas, law, t, guess, 1e-8, 0, {
        left: 2,
      });
    const observation: AutoMovieCoreSolidTraceSolve.IObservation = {
      failure: null,
      trial: null,
      meeting: null,
      step: null,
    };
    const observed: IAutoMovieSolidIntersection.IPoint | null =
      solidTraceSolveSolveOn(
        partSurface,
        atlas,
        law,
        t,
        guess,
        1e-8,
        0,
        { left: 2 },
        observation,
      );
    assert.ok(fast !== null && observed !== null);
    assert.ok(Object.is(fast.s, observed.s));
    assert.ok(Object.is(fast.phi, observed.phi));
    assert.ok(Object.is(fast.y, observed.y));
    assert.ok(Object.is(fast.theta, observed.theta));
    assert.ok(Object.is(fast.angle, observed.angle));
    for (let k: number = 0; k < 3; ++k) {
      assert.ok(Object.is(fast.point[k], observed.point[k]));
      assert.ok(Object.is(fast.tangent[k], observed.tangent[k]));
      assert.ok(Object.is(fast.second[k], observed.second[k]));
    }
    for (let k: number = 0; k < 4; ++k) {
      assert.ok(Object.is(fast.rate[k], observed.rate[k]));
      assert.ok(Object.is(fast.rate2[k], observed.rate2[k]));
    }

    assert.equal(
      requireGeometryValue(solidBodyMergeReverses(hostSurface, 10, 4, 8)),
      false,
    );
  });

  test("probeSolidMeshCorridor preserves exact clearance and witness across periodic edges", (): void => {
    const period: number = 2 * Math.PI;
    const vertices: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map([
      [0, [0, 0]],
      [1, [10, 0]],
      [2, [10, 2]],
      [3, [0, 2]],
      [4, [4, 0.5]],
      [5, [6, 0.5]],
      [6, [6, 1.5]],
      [7, [4, 1.5]],
    ]);
    const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [
      { a: 0, b: 1, turn: 0 },
      { a: 1, b: 2, turn: 0 },
      { a: 2, b: 3, turn: 0 },
      { a: 3, b: 0, turn: 0 },
      { a: 4, b: 5, turn: 0 },
      { a: 5, b: 6, turn: 0 },
      { a: 6, b: 7, turn: 0 },
      { a: 7, b: 4, turn: 0 },
    ];
    const probe: Readonly<AutoMovieVector2Tuple> | null = requireGeometryValue(
      probeSolidMeshCorridor(vertices, edges, edges[0]!, period),
    );
    assert.ok(probe !== null);
    assert.equal(probe[0], 5);
    assert.ok(probe[1] > 0 && probe[1] < 0.5);
  });
});
