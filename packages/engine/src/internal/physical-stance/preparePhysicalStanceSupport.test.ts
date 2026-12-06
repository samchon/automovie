import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSupport } from "./preparePhysicalStanceSupport";

describe("preparePhysicalStanceSupport", () => {
  // The margin is 0.02 m (Koolen et al., Section III-B).
  const key = (p: { x: number; z: number }): string => `${Math.round(p.x * 1e9) / 1e9},${Math.round(p.z * 1e9) / 1e9}`;
  const box = (x0: number, x1: number, z0: number, z1: number) => [
    { x: x0, y: 0, z: z0 },
    { x: x1, y: 0, z: z0 },
    { x: x1, y: 0, z: z1 },
    { x: x0, y: 0, z: z1 },
  ];
  const support = preparePhysicalStanceSupport();
  const ankle = { x: 9, y: 0, z: 9 };

  test("takes a seated foot's outline and shrinks the hull once", () => {
    const { feet, hull, polygon } = support([{ limb: "left", outline: box(0, 0.2, 0, 0.1), flat: 1, ankle }]);
    assert.deepEqual(feet[0]!.points, box(0, 0.2, 0, 0.1));
    assert.deepEqual(hull.map(key).sort(), ["0,0", "0,0.1", "0.2,0", "0.2,0.1"]);
    assert.deepEqual(polygon.map(key).sort(), ["0.02,0.02", "0.02,0.08", "0.18,0.02", "0.18,0.08"]);
  });

  test("shortens an edge contact along its length only", () => {
    const edge = [
      { x: 0, y: 0, z: 0 },
      { x: 0.2, y: 0, z: 0 },
    ];
    const { feet, hull } = support([{ limb: "left", outline: box(0, 0.2, 0, 0.1), flat: 0, ankle, edge }]);
    assert.deepEqual(feet[0]!.points, edge);
    assert.deepEqual(hull.map(key).sort(), ["0.02,0", "0.18,0"]);
  });

  test("falls back to the ankle without an edge", () => {
    const { hull } = support([{ limb: "left", outline: [], flat: 0, ankle }]);
    assert.deepEqual(hull, [ankle]);
  });

  test("draws a ramping foot's contacts from the bearing hull by its share", () => {
    // The nearest point of the full foot to (1, 0.1) is (0.2, 0.1); half way is 0.6.
    const { hull } = support([
      { limb: "full", outline: box(0, 0.2, 0, 0.2), flat: 1, ankle },
      { limb: "ramp", outline: [], flat: 0, ankle: { x: 1, y: 0, z: 0.1 }, bearing: 0.5 },
    ]);
    assert.ok(hull.some((p) => key(p) === "0.6,0.1"));
    assert.ok(!hull.some((p) => p.x > 0.6 + 1e-12));
  });
});
