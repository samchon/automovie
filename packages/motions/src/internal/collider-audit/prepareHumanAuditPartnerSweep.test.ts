import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanAuditPartnerSweep } from "./prepareHumanAuditPartnerSweep";

describe("prepareHumanAuditPartnerSweep", () => {
  // Deterministic boxes: a linear congruential draw in a 20 m cube, each box
  // up to 2 m wide on every axis.
  const draw = (seed: number) => {
    let state: number = seed;
    return (): number => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    };
  };
  const boxes = (count: number, next: () => number): Float64Array => {
    const out: Float64Array = new Float64Array(count * 6);
    for (let b: number = 0; b < count; ++b)
      for (let axis: number = 0; axis < 3; ++axis) {
        const low: number = 20 * next();
        out[b * 6 + axis] = low;
        out[b * 6 + 3 + axis] = low + 2 * next();
      }
    return out;
  };
  const brute = (bounds: Float64Array, count: number): string[] => {
    const out: string[] = [];
    for (let a: number = 0; a < count; ++a)
      for (let b: number = a + 1; b < count; ++b) {
        let meets: boolean = true;
        for (let axis: number = 0; axis < 3; ++axis)
          meets &&= bounds[a * 6 + axis]! <= bounds[b * 6 + 3 + axis]! && bounds[b * 6 + axis]! <= bounds[a * 6 + 3 + axis]!;
        if (meets) out.push(`${a}+${b}`);
      }
    return out;
  };
  const swept = (sweep: ReturnType<typeof prepareHumanAuditPartnerSweep>, bounds: Float64Array): string[] => {
    const out: string[] = [];
    sweep(bounds, (one: number, other: number): void => {
      assert.ok(one < other);
      out.push(`${one}+${other}`);
    });
    return out.sort();
  };

  test("finds exactly the boxes that meet, once each, over samples that reorder them", () => {
    const next = draw(7);
    const sweep = prepareHumanAuditPartnerSweep(150);
    for (let sample: number = 0; sample < 6; ++sample) {
      const bounds: Float64Array = boxes(150, next);
      assert.deepEqual(swept(sweep, bounds), brute(bounds, 150).sort());
    }
  });

  test("counts touching boxes as meeting and an empty box as meeting nothing", () => {
    const sweep = prepareHumanAuditPartnerSweep(3);
    const bounds: Float64Array = Float64Array.from([
      0, 0, 0, 1, 1, 1,
      1, 0, 0, 2, 1, 1,
      Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity,
    ]);
    assert.deepEqual(swept(sweep, bounds), ["0+1"]);
  });
});
