import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sampleBilinearFace } from "./sampleBilinearFace";

describe("sampleBilinearFace", () => {
  test("reads a rectangle's chart as an affine map", () => {
    const rectangle = [
      { s: 0, t: 0 },
      { s: 2, t: 0 },
      { s: 2, t: 4 },
      { s: 0, t: 4 },
    ];
    assert.equal(sampleBilinearFace(rectangle, "s", 0.5, 0.25), 1);
    assert.equal(sampleBilinearFace(rectangle, "t", 0.5, 0.25), 1);
  });

  test("returns each corner at its own local coordinates", () => {
    const quad = [
      { s: 0, t: 0 },
      { s: 1, t: 0 },
      { s: 1, t: 1 },
      { s: 0, t: 2 },
    ];
    const at: Array<[number, number]> = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    at.forEach(([u, v], k: number): void => {
      assert.equal(sampleBilinearFace(quad, "s", u, v), quad[k]!.s);
      assert.equal(sampleBilinearFace(quad, "t", u, v), quad[k]!.t);
    });
  });

  test("averages the four corners at the centre of a non-affine quad", () => {
    const quad = [
      { s: 0, t: 0 },
      { s: 1, t: 0 },
      { s: 1, t: 1 },
      { s: 0, t: 2 },
    ];
    // (0 + 0 + 1 + 2) / 4
    assert.equal(sampleBilinearFace(quad, "t", 0.5, 0.5), 0.75);
  });
});
