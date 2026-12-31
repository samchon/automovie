import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { ICoveredWay } from "./ICoveredWay";
import { coverWay } from "./coverWay";

/** Curves of a body whose place is stated by one cubic per axis over two seconds. */
function moving(body: number, x: number[], z: number[]): IAutoMovieResolvedPieces {
  const times = Float64Array.of(0, 2);
  return {
    body,
    interval: { start: 0, end: 2 },
    holder: -1,
    place: { kind: "place", width: 3, times, coefficients: Float64Array.from([...x, 0, 0, 0, 0, ...z]) },
    attitude: { kind: "attitude", width: 4, times, coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    coordinates: [],
    still: new Float64Array(0),
  };
}

/**
 * Cover the way of a rider that goes along z as t squared, seen from a cart that goes along x as t.
 * Their relative speed is sqrt(1 + 4 t^2).
 */
function coverCurve(distance: number, time: number): IAutoMovieStagingResult<ICoveredWay> {
  const block = (id: string) =>
    createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const stage: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    tolerance: { ...TRIAL_SETTING.tolerance, distance, time },
    id: "curving-speed",
    gravity: { x: 0, y: 0, z: 0 },
    end: atMoment("end"),
    bodies: [
      placeBody("rider", block("rider"), { place: TRIAL_ORIGIN }),
      placeBody("cart", block("cart"), { place: TRIAL_ORIGIN }),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  };
  const pieces = [
    moving(0, [0, 0, 0, 0], [0, 0, 1, 0]),
    moving(1, [0, 1, 0, 0], [0, 0, 0, 0]),
  ];
  const root = (body: number) => ({ type: "fixed" as const, body, link: 0, site: -1, transform: TRIAL_ORIGIN });
  return withTimed(stage, (timed) =>
    coverWay(
      { timed, movement: { pieces, added: [], locks: [], masses: [], corrections: [], swings: [] } as never },
      { frame: root(0), in: root(1) },
      { start: 0, end: 2 },
    ));
}

test("a curving speed is halved until its covered length is proven within a fine distance tolerance", () => {
  const exact = Math.sqrt(17) + AutoMovieGeometryMath.log(4 + Math.sqrt(17)) / 4;
  for (const distance of [1e-9, 1e-4]) {
    const result = coverCurve(distance, 1e-6);
    const covered: ICoveredWay = acceptStaged(result);
    assert.equal(result.warnings, undefined);

    const last = covered[covered.length - 1]!;
    const total = last.metres + ((last.speeds[0] + last.speeds[1]) / 2) * (last.end - last.start);
    assert.ok(Math.abs(total - exact) <= distance, `distance ${distance}: covered ${total}, exact ${exact}`);
    // The clock bounds the halving: no step is shorter than half the time tolerance.
    assert.ok(covered.every((step) => step.end - step.start > 5e-7));
    assert.equal(covered[0]!.start, 0);
    assert.equal(last.end, 2);
    covered.slice(1).forEach((step, index) => assert.equal(step.start, covered[index]!.end));
  }
});

test("a way that the time tolerance keeps from its distance comes with its steps and a warning", () => {
  const result = coverCurve(1e-9, 0.5);
  assert.deepEqual(acceptStaged(result).map(({ start, end }) => [start, end]), [[0, 0.5], [0.5, 1], [1, 1.5], [1.5, 2]]);
  assert.equal(result.warnings?.length, 1);
  const [warning] = result.warnings!;
  assert.equal(warning!.kind, "undecided");
  assert.equal(warning!.severity, "warning");
  assert.deepEqual(warning!.value, [0, 0.5]);
  assert.match(warning!.reason, /time tolerance/);
});
