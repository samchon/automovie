import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftApertureConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftApertureOutline } from "./humanLoftApertureOutline";
import { humanLoftApertureSigned } from "./humanLoftApertureSigned";

describe("humanLoftApertureSigned", () => {
  // A star outline of 24 points in the plane z = 0, charted with lateral -X and up +Y.
  const margin: AutoMovieVector3Tuple[] = Array.from({ length: 24 }, (_: unknown, i: number): AutoMovieVector3Tuple => {
    const t: number = (2 * Math.PI * i) / 24;
    const r: number = i % 2 === 0 ? 10 : 6;
    return [r * Math.cos(t), r * Math.sin(t), 0];
  });
  const outline: IAutoMovieHumanLoftApertureConstruction.IOutline = humanLoftApertureOutline(
    { name: "star", order: 0, coefficients: [0, 0, 0], forward: [0, 0, 1], depth: 2 },
    margin,
  );

  test("equals the full scan's signed distance, negative inside, at every point in reach", () => {
    for (let x: number = -13; x <= 13; x += 0.37)
      for (let y: number = -13; y <= 13; y += 0.41) {
        const [u, v] = [-x, y];
        let nearest: number = Infinity;
        let inside: boolean = false;
        outline.points.forEach((c: [number, number], i: number): void => {
          const a: [number, number] = outline.points[(i + 23) % 24]!;
          if (a[1] > v !== c[1] > v && u < ((c[0] - a[0]) * (v - a[1])) / (c[1] - a[1]) + a[0]) inside = !inside;
          const du: number = c[0] - a[0];
          const dv: number = c[1] - a[1];
          const w: number = Math.min(1, Math.max(0, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv)));
          nearest = Math.min(nearest, (a[0] + w * du - u) ** 2 + (a[1] + w * dv - v) ** 2);
        });
        const expected: number = inside ? -Math.sqrt(nearest) : Math.sqrt(nearest);
        assert.equal(humanLoftApertureSigned(outline, [x, y, 0.5], 4), expected);
      }
  });

  test("reads Infinity outside the depth window or beyond the box by more than the reach", () => {
    assert.equal(humanLoftApertureSigned(outline, [0, 0, 2.5], 4), Infinity);
    assert.equal(humanLoftApertureSigned(outline, [0, 0, -2.5], 4), Infinity);
    assert.equal(humanLoftApertureSigned(outline, [0, 14.5, 0], 4), Infinity);
    assert.ok(humanLoftApertureSigned(outline, [0, 13.5, 0], 4) < Infinity);
  });
});
