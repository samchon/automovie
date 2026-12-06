import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidZipBand } from "./solidZipBand";

describe("solidZipBand", () => {
  test("zips two staggered rings by advancing the side whose next vertex is nearer", () => {
    const quarter: number = Math.PI / 2;
    const x = { vertices: [0, 1, 2, 3], angles: [0, quarter, 2 * quarter, 3 * quarter] };
    const y = { vertices: [10, 11, 12, 13], angles: [0.5 * quarter, 1.5 * quarter, 2.5 * quarter, 3.5 * quarter] };
    // Each ring vertex lies half a step past the other's, so the advances alternate.
    assert.deepEqual(solidZipBand(x, y), [
      [0, 1, 10],
      [1, 11, 10],
      [1, 2, 11],
      [2, 12, 11],
      [2, 3, 12],
      [3, 13, 12],
      [3, 0, 13],
      [0, 10, 13],
    ]);
  });

  test("uses every edge of both rings once when their counts differ", () => {
    const x = { vertices: [0, 1, 2], angles: [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3] };
    const y = { vertices: [10, 11, 12, 13, 14], angles: [0.1, 1.3, 2.5, 3.7, 4.9] };
    const band: [number, number, number][] = solidZipBand(x, y);
    assert.equal(band.length, 3 + 5);
    const edges: string[] = band.map(([a, b, c]: [number, number, number]): string => (a < 10 && b < 10 ? `x${a}>${b}` : `y${c}>${b}`)).sort();
    assert.deepEqual(edges, ["x0>1", "x1>2", "x2>0", "y10>11", "y11>12", "y12>13", "y13>14", "y14>10"]);
  });
});
