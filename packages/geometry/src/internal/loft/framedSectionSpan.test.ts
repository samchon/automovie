import type { AutoMovieVector3Tuple, IAutoMoviePlaneFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { framedSectionSpan } from "./framedSectionSpan";

/** Section `angle` along a circular bend of radius 1 that starts upright. */
function bend(angle: number): IAutoMoviePlaneFrame {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  return { origin: [1 - c, s, 0], n: [-s, -c, 0], u: [c, -s, 0], v: [0, 0, 1] };
}
const near = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, by: number): void =>
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= by, `${a} != ${b}`);

describe("framedSectionSpan", () => {
  test("keeps both frames and follows the bend between them", () => {
    const from: IAutoMoviePlaneFrame = bend(0);
    const to: IAutoMoviePlaneFrame = bend(Math.PI / 2);
    const span = framedSectionSpan(from, to);
    assert.ok(typeof span !== "string");
    for (const [phase, frame] of [[0, from], [1, to]] as const)
      assert.deepEqual(span.place(phase), { origin: frame.origin, u: frame.u, v: frame.v });
    const middle = span.place(0.5);
    near(middle.origin, bend(Math.PI / 4).origin, 3e-4);
    near(middle.u, bend(Math.PI / 4).u, 3e-4);
    near(middle.v, [0, 0, 1], 1e-15);
  });

  test("advances square to the sections and bounds its own derivatives", () => {
    const span = framedSectionSpan(bend(0.2), bend(1.1));
    assert.ok(typeof span !== "string");
    const start: AutoMovieVector3Tuple = span.rate(0).origin;
    assert.ok(Math.abs(start[0] * bend(0.2).u[0] + start[1] * bend(0.2).u[1]) <= 1e-12);
    for (let i: number = 0; i <= 16; i++) {
      const rate = span.rate(i / 16);
      assert.ok(Math.hypot(...rate.u) <= span.bend.turn);
      const near01 = [Math.max(0, i / 16 - 1e-4), Math.min(1, i / 16 + 1e-4)] as const;
      const change = span.rate(near01[1]).origin.map((v, k) => (v - span.rate(near01[0]).origin[k]!) / (near01[1] - near01[0]));
      assert.ok(Math.hypot(...change) <= span.bend.origin + 1e-6);
    }
  });

  test("turns a level span by nothing", () => {
    const to: IAutoMoviePlaneFrame = { ...bend(0), origin: [0, 3, 0] };
    const span = framedSectionSpan(bend(0), to);
    assert.ok(typeof span !== "string");
    assert.equal(span.stretch, 1);
    assert.equal(span.bend.turn, 0);
    near(span.place(0.25).origin, [0, 0.75, 0], 1e-15);
  });

  test("refuses a frame behind and half a turn about the way itself", () => {
    assert.match(framedSectionSpan(bend(0.5), bend(0)) as string, /ahead/);
    const turned: IAutoMoviePlaneFrame = { origin: [0, 1, 0], n: [0, -1, 0], u: [-1, 0, 0], v: [0, 0, -1] };
    assert.match(framedSectionSpan(bend(0), turned) as string, /half a turn/);
  });
});
