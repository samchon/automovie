import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieEnginePlanarSupport as Support } from "../index";

const RADIUS: number = 0.125;
const CAPSULE: Support.ILink = { type: "capsule", length: 1, radius: RADIUS };
const LINKS: Support.IProps["links"] = {
  first: CAPSULE, second: CAPSULE, third: CAPSULE, fourth: CAPSULE,
};

function angles(minimum: number, maximum: number = minimum): Support.IBounds {
  return { minimum: minimum * Math.PI / 180, maximum: maximum * Math.PI / 180 };
}

function near(actual: number, want: number): void {
  assert.ok(Math.abs(actual - want) < 1e-12, `${actual} differs from ${want}`);
}

describe("AutoMovieEnginePlanarSupport", (): void => {
  /**
   * @evidence contracts/development/testing.md#behavioral-verification Checks the exported search and one-trial closure on the same authored plant.
   * @evidence contracts/development/testing.md#independent-expectations A unit chain facing −60, 0, 60 and 0 degrees drops 3 m; the opposed horizontal components cancel. The capsule centre must finish one radial distance above the floor.
   */
  test("finds both distal angles while the planted terminal stays on its authored Z", (): void => {
    const root = { x: 2, y: 3 + RADIUS, z: 5 };
    const input: Support.IProps = {
      root,
      links: LINKS,
      joints: {
        first: angles(-70, -50), second: angles(50, 70), third: angles(50, 70), fourth: angles(-70, -50),
      },
      floor: 0,
      terminal: { minimum: 5, maximum: 5, preferred: 5 },
      preferred: { third: Math.PI / 9, fourth: -7 * Math.PI / 36 },
      bend: -1,
    };
    const nominal = Support.close(input);
    assert.ok(!nominal.success && nominal.errors[0]?.cause === "infeasible");
    const result = Support.project(input);
    assert.ok(result.success && result.value !== null);
    const { points, directions } = result.value;
    assert.deepEqual(points.terminal, { x: 2, y: RADIUS, z: 5 });
    assert.equal(result.value.bend, -1);
    assert.notDeepEqual({ third: directions.third, fourth: directions.fourth }, input.preferred);
    for (const { first, second, previous, limits } of [
      { first: points.root, second: points.firstEnd, previous: 0, limits: input.joints.first },
      { first: points.firstEnd, second: points.secondEnd, previous: directions.first, limits: input.joints.second },
      { first: points.secondEnd, second: points.thirdEnd, previous: directions.second, limits: input.joints.third },
      { first: points.thirdEnd, second: points.terminal, previous: directions.third, limits: input.joints.fourth },
    ]) {
      near(Math.hypot(second.y - first.y, second.z - first.z), 1);
      assert.ok(Math.min(first.y, second.y) >= RADIUS);
      const turn: number = Math.atan2(second.z - first.z, first.y - second.y) - previous;
      assert.ok(turn >= limits.minimum - 1e-12 && turn <= limits.maximum + 1e-12);
    }
    assert.deepEqual(Support.project(input), result);
  });

  /**
   * @evidence contracts/development/testing.md#independent-expectations Three down-pointing links and one at 60 degrees drop 3.5 m and advance √3 / 2 m.
   */
  test("derives free terminal Z exactly from locked native angles across a full turn", (): void => {
    const result = Support.project({
      root: { x: 0, y: 3.5 + RADIUS, z: 0 },
      links: LINKS,
      joints: { first: angles(360), second: angles(0), third: angles(60), fourth: angles(-60) },
      floor: 0,
      terminal: { minimum: 0, maximum: 1, preferred: 0 },
      preferred: { third: 0, fourth: 0 },
    });
    assert.ok(result.success && result.value !== null);
    near(result.value.points.terminal.z, Math.sqrt(3) / 2);
    near(result.value.points.terminal.y, RADIUS);
    near(result.value.directions.first, 2 * Math.PI);
  });

  test("supports the lower axis endpoint of an upward terminal and keeps an explicit lift", (): void => {
    const result = Support.close({
      root: { x: 0, y: 3.25 + RADIUS, z: 0 },
      links: LINKS,
      joints: { first: angles(0), second: angles(0), third: angles(0), fourth: angles(180) },
      floor: 0,
      terminal: { minimum: 0, maximum: 0, preferred: 0, lift: 0.25 },
      preferred: { third: 0, fourth: Math.PI },
    });
    assert.ok(result.success && result.value !== null);
    near(result.value.points.thirdEnd.y, 0.25 + RADIUS);
    near(result.value.points.terminal.y, 1.25 + RADIUS);
  });

  test("seats a horizontal cylinder at its radius and rejects a penetrated locked pose", (): void => {
    const cylinder: Support.ILink = { ...CAPSULE, type: "cylinder" };
    const input: Support.IProps = {
      root: { x: 0, y: 3 + RADIUS, z: 0 },
      links: { first: cylinder, second: cylinder, third: cylinder, fourth: cylinder },
      joints: { first: angles(0), second: angles(0), third: angles(0), fourth: angles(90) },
      floor: 0,
      terminal: { minimum: 1, maximum: 1, preferred: 1 },
      preferred: { third: 0, fourth: Math.PI / 2 },
    };
    const posed = Support.close(input);
    assert.ok(posed.success && posed.value !== null);
    near(posed.value.points.thirdEnd.y, RADIUS);
    near(posed.value.points.terminal.y, RADIUS);
    const penetrated = Support.project({ ...input, root: { ...input.root, y: 3 } });
    assert.ok(!penetrated.success && penetrated.errors[0]?.cause === "infeasible");
  });

  test("admits a completely folded proximal pair when its native angles and surfaces permit it", (): void => {
    const result = Support.close({
      root: { x: 0, y: 2 + RADIUS, z: 0 },
      links: LINKS,
      joints: { first: angles(0), second: angles(180), third: angles(-180), fourth: angles(0) },
      floor: 0,
      terminal: { minimum: 0, maximum: 0, preferred: 0 },
      preferred: { third: 0, fourth: 0 },
      bend: -1,
    });
    assert.ok(result.success && result.value !== null);
    assert.deepEqual(result.value.points.root, result.value.points.secondEnd);
    near(result.value.points.firstEnd.y, 1 + RADIUS);
  });

  test("gathers bad input paths and distinguishes beyond-reach terminal placement", (): void => {
    const input: Support.IProps = {
      root: { x: 0, y: 3 + RADIUS, z: 0 },
      links: LINKS,
      joints: { first: angles(-90, 90), second: angles(-90, 90), third: angles(-90, 90), fourth: angles(-90, 90) },
      floor: 0,
      terminal: { minimum: 5, maximum: 6, preferred: 5 },
      preferred: { third: 0, fourth: 0 },
    };
    const unreachable = Support.project(input);
    assert.ok(!unreachable.success && unreachable.errors[0]?.cause === "infeasible");
    const invalid = Support.project({
      ...input,
      links: { ...LINKS, first: { ...CAPSULE, length: 0 }, third: { ...CAPSULE, radius: -1 } },
      terminal: { ...input.terminal, lift: -1 },
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map(({ path }) => path), [
      "$input.links.first.length",
      "$input.links.third.radius",
      "$input.terminal.lift",
    ]);
  });
});
