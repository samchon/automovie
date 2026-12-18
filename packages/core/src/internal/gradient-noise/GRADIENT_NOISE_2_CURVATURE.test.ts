import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GRADIENT_NOISE_2_CURVATURE } from "./GRADIENT_NOISE_2_CURVATURE";

describe("GRADIENT_NOISE_2_CURVATURE", () => {
  // Greatest absolute first, second and third derivative of the fade
  // 6t^5 - 15t^4 + 10t^3 on [0, 1]: at 1/2, at (3 - sqrt 3) / 6 and at 0.
  const S1: number = 15 / 8;
  const S2: number = 10 / Math.sqrt(3);
  const S3: number = 60;

  // Over the four corners, with |p|, |q| <= 1 the parts of the direction:
  // the second derivatives of the weights add up to at most BEND, the third
  // ones to at most 2 S3 + 4 S1 S2, and every offset is at most sqrt 2 long.
  const BEND: number = 2 * S2 + 4 * S1 * S1;
  const ALONG_CELL: number =
    Math.SQRT2 *
    (Math.SQRT2 * (2 * S3 + 4 * S1 * S2) + BEND + 2 * BEND);
  // Turning the direction turns the form by at most 2 BEND and the rise by at
  // most 2 sqrt 2 S1, which is also its greatest size.
  const ALONG_TURN: number =
    Math.SQRT2 * (Math.SQRT2 * 2 * BEND + 4 * 2 * Math.SQRT2 * S1);

  /** The greatest second derivative at one place along one direction. */
  function bend(u: number, v: number, turn: number): number {
    const ex: number = Math.cos(turn);
    const ey: number = Math.sin(turn);
    const su: number = u * u * u * (u * (u * 6 - 15) + 10);
    const sv: number = v * v * v * (v * (v * 6 - 15) + 10);
    const du: number = 30 * u * u * (1 - u) * (1 - u);
    const dv: number = 30 * v * v * (1 - v) * (1 - v);
    const ddu: number = 60 * u * (1 - u) * (1 - 2 * u);
    const ddv: number = 60 * v * (1 - v) * (1 - 2 * v);
    let sum: number = 0;
    for (let a: number = 0; a < 2; ++a)
      for (let b: number = 0; b < 2; ++b) {
        const s: number = 2 * a - 1;
        const t: number = 2 * b - 1;
        const wu: number = a === 0 ? 1 - su : su;
        const wv: number = b === 0 ? 1 - sv : sv;
        const form: number =
          ex * ex * s * ddu * wv +
          2 * ex * ey * s * du * t * dv +
          ey * ey * wu * t * ddv;
        const rise: number = 2 * (ex * s * du * wv + ey * wu * t * dv);
        const x: number = form * (u - a) + rise * ex;
        const y: number = form * (v - b) + rise * ey;
        sum += Math.sqrt(x * x + y * y);
      }
    return sum * Math.SQRT2;
  }

  test("bounds the second derivative over the whole cell and every direction", () => {
    // Mirroring the cell in u or v maps the sum onto itself with the direction
    // mirrored, and so does exchanging u and v. A quarter of the cell with the
    // directions within 45 degrees of u therefore stands for all of them.
    const boxes: [u: number, v: number, turn: number, h: number, k: number][] =
      [[0.25, 0.25, 0, 0.25, Math.PI / 4]];
    let greatest: number = 0;
    while (boxes.length > 0) {
      const [u, v, turn, h, k] = boxes.pop()!;
      const middle: number = bend(u, v, turn);
      greatest = Math.max(greatest, middle);
      const cell: number = 2 * h * ALONG_CELL;
      const turned: number = k * ALONG_TURN;
      if (middle + cell + turned <= GRADIENT_NOISE_2_CURVATURE) continue;
      // A middle over the bound would be a counterexample, not a coarse box.
      assert.ok(
        middle <= GRADIENT_NOISE_2_CURVATURE,
        `${middle} at ${u}, ${v} along ${turn}`,
      );
      if (cell >= turned)
        for (const x of [u - h / 2, u + h / 2])
          for (const y of [v - h / 2, v + h / 2])
            boxes.push([x, y, turn, h / 2, k]);
      else
        boxes.push(
          [u, v, turn - k / 2, h, k / 2],
          [u, v, turn + k / 2, h, k / 2],
        );
    }
    assert.ok(greatest > 13, `the bound is loose: ${greatest}`);
  });
});
