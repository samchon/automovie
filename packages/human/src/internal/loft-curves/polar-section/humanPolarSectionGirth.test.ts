import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanPolarSectionGirth } from "./humanPolarSectionGirth";

describe("humanPolarSectionGirth", () => {
  test("is a regular polygon's perimeter 2 n r sin(pi / n) for equal radii", () => {
    for (const n of [4, 7, 64])
      assert.ok(Math.abs(humanPolarSectionGirth(new Array<number>(n).fill(3)) - 2 * n * 3 * Math.sin(Math.PI / n)) < 1e-12);
  });

  test("bridges a dent like a tape, reading the hull's perimeter", () => {
    const radii: number[] = [1, 0.5, 1, 1, 1, 1, 1, 1];
    // The dented point lies inside the chord of its neighbours, so the hull is the other seven.
    const hull: [number, number][] = radii
      .map((r: number, j: number): [number, number] => [r * Math.cos((j * Math.PI) / 4), r * Math.sin((j * Math.PI) / 4)])
      .filter((_: [number, number], j: number): boolean => j !== 1);
    let perimeter: number = 0;
    hull.forEach((p: [number, number], i: number): void => {
      const q: [number, number] = hull[(i + 1) % hull.length]!;
      perimeter += Math.hypot(q[0] - p[0], q[1] - p[1]);
    });
    assert.ok(Math.abs(humanPolarSectionGirth(radii) - perimeter) < 1e-12);
  });
});
