import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { peakShare } from "./peakShare";

const at = (time: number, limits: Readonly<Record<string, number>>) =>
  ({ time, names: Object.keys(limits), shares: Float64Array.from(Object.values(limits)) });

describe("peakShare", () => {
  it("bounds the peak of a parabola between two of its points", () => {
    // It peaks at one between the two in the middle.
    const share = (time: number): number => 1 - (time - 1.5) ** 2;
    const [a, b, c, d] = [0, 1, 2, 3].map((time) => at(time, { knee: share(time) })) as [ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>];
    assert.ok(Math.abs(peakShare([a, b, c, d]) - 1) < 1e-12);
    assert.ok(Math.abs(peakShare([null, b, c, d]) - 1) < 1e-12);
  });

  it("follows a limit by its name where others come and go", () => {
    const before = at(0, { hold: 5, knee: 0.5 });
    const from = at(1, { knee: 0.5, sole: 0.9 }), to = at(2, { sole: 0.9, knee: 0.5 });
    const after = at(3, { sole: 0.9, knee: 0.5 });
    assert.ok(Math.abs(peakShare([before, from, to, after]) - 0.9) < 1e-12);
  });

  it("leaves a limit that begins or ends at one of the two times to that time", () => {
    assert.equal(peakShare([null, at(1, { hold: 4 }), at(2, { sole: 3 }), null]), 0);
  });

  it("does not bound a limit that neither neighbour has", () => {
    assert.equal(peakShare([at(0, { hold: 0 }), at(1, { knee: 0 }), at(2, { knee: 0 }), null]), Infinity);
  });
});
