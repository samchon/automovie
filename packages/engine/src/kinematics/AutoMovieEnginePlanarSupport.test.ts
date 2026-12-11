import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieEnginePlanarSupport as Support } from "../index";

const RADIUS: number = 0.125;
const CAPSULE: Support.ILink = { type: "capsule", length: 1, radius: RADIUS };
const LINKS: Support.IProps["links"] = [CAPSULE, CAPSULE, CAPSULE, CAPSULE];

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
      joints: [angles(-70, -50), angles(50, 70), angles(50, 70), angles(-70, -50)],
      floor: 0,
      terminal: { minimum: 5, maximum: 5, preferred: 5 },
      preferred: [Math.PI / 9, -7 * Math.PI / 36],
      bend: -1,
    };
    const nominal = Support.close(input);
    assert.ok(!nominal.success && nominal.errors[0]?.cause === "infeasible");
    const result = Support.project(input);
    assert.ok(result.success && result.value !== null);
    assert.deepEqual(result.value.points[4], { x: 2, y: RADIUS, z: 5 });
    assert.equal(result.value.bend, -1);
    assert.notDeepEqual(result.value.directions.slice(2), input.preferred);
    for (const [i, first] of result.value.points.slice(0, 4).entries()) {
      const second = result.value.points[i + 1]!;
      near(Math.hypot(second.y - first.y, second.z - first.z), 1);
      assert.ok(Math.min(first.y, second.y) >= RADIUS);
      const turn: number = Math.atan2(second.z - first.z, first.y - second.y) -
        (i === 0 ? 0 : result.value.directions[i - 1]!);
      const limits: Support.IBounds = input.joints[i]!;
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
      joints: [angles(360), angles(0), angles(60), angles(-60)],
      floor: 0,
      terminal: { minimum: 0, maximum: 1, preferred: 0 },
      preferred: [0, 0],
    });
    assert.ok(result.success && result.value !== null);
    near(result.value.points[4].z, Math.sqrt(3) / 2);
    near(result.value.points[4].y, RADIUS);
    near(result.value.directions[0], 2 * Math.PI);
  });

  test("supports the lower axis endpoint of an upward terminal and keeps an explicit lift", (): void => {
    const result = Support.close({
      root: { x: 0, y: 3.25 + RADIUS, z: 0 },
      links: LINKS,
      joints: [angles(0), angles(0), angles(0), angles(180)],
      floor: 0,
      terminal: { minimum: 0, maximum: 0, preferred: 0, lift: 0.25 },
      preferred: [0, Math.PI],
    });
    assert.ok(result.success && result.value !== null);
    near(result.value.points[3].y, 0.25 + RADIUS);
    near(result.value.points[4].y, 1.25 + RADIUS);
  });

  test("seats a horizontal cylinder at its radius and rejects a penetrated locked pose", (): void => {
    const cylinder: Support.ILink = { ...CAPSULE, type: "cylinder" };
    const input: Support.IProps = {
      root: { x: 0, y: 3 + RADIUS, z: 0 },
      links: [cylinder, cylinder, cylinder, cylinder],
      joints: [angles(0), angles(0), angles(0), angles(90)],
      floor: 0,
      terminal: { minimum: 1, maximum: 1, preferred: 1 },
      preferred: [0, Math.PI / 2],
    };
    const posed = Support.close(input);
    assert.ok(posed.success && posed.value !== null);
    near(posed.value.points[3].y, RADIUS);
    near(posed.value.points[4].y, RADIUS);
    const penetrated = Support.project({ ...input, root: { ...input.root, y: 3 } });
    assert.ok(!penetrated.success && penetrated.errors[0]?.cause === "infeasible");
  });

  test("admits a completely folded proximal pair when its native angles and surfaces permit it", (): void => {
    const result = Support.close({
      root: { x: 0, y: 2 + RADIUS, z: 0 },
      links: LINKS,
      joints: [angles(0), angles(180), angles(-180), angles(0)],
      floor: 0,
      terminal: { minimum: 0, maximum: 0, preferred: 0 },
      preferred: [0, 0],
      bend: -1,
    });
    assert.ok(result.success && result.value !== null);
    assert.deepEqual(result.value.points[0], result.value.points[2]);
    near(result.value.points[1].y, 1 + RADIUS);
  });

  test("gathers bad input paths and distinguishes beyond-reach terminal placement", (): void => {
    const input: Support.IProps = {
      root: { x: 0, y: 3 + RADIUS, z: 0 },
      links: LINKS,
      joints: [angles(-90, 90), angles(-90, 90), angles(-90, 90), angles(-90, 90)],
      floor: 0,
      terminal: { minimum: 5, maximum: 6, preferred: 5 },
      preferred: [0, 0],
    };
    const unreachable = Support.project(input);
    assert.ok(!unreachable.success && unreachable.errors[0]?.cause === "infeasible");
    const invalid = Support.project({
      ...input,
      links: [{ ...CAPSULE, length: 0 }, CAPSULE, { ...CAPSULE, radius: -1 }, CAPSULE],
      terminal: { ...input.terminal, lift: -1 },
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map(({ path }) => path), [
      "$input.links[0].length",
      "$input.links[2].radius",
      "$input.terminal.lift",
    ]);
  });
});
