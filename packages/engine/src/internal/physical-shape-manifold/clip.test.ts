import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFlat } from "./IFlat";
import { clip } from "./clip";

const SQUARE: IFlat[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

describe("clip", () => {
  it("clips a polygon to the overlap of two offset squares", () => {
    const subject: IFlat[] = SQUARE.map((p) => ({ x: p.x + 1, y: p.y + 1 }));
    const output = clip(subject, SQUARE);
    // The overlap is the unit square [1, 2]².
    assert.equal(Math.abs(area(output)), 1);
    for (const p of output) assert.ok(p.x >= 1 && p.x <= 2 && p.y >= 1 && p.y <= 2);
  });

  it("clips a segment to the window by its entry and exit parameters", () => {
    assert.deepEqual(clip([{ x: -1, y: 1 }, { x: 3, y: 1 }], SQUARE), [
      { x: 0, y: 1 },
      { x: 2, y: 1 },
    ]);
  });

  it("returns nothing for a segment wholly outside", () => {
    assert.deepEqual(clip([{ x: -1, y: 3 }, { x: 3, y: 3 }], SQUARE), []);
  });
});

function area(polygon: IFlat[]): number {
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i]!;
    const q = polygon[(i + 1) % polygon.length]!;
    sum += p.x * q.y - q.x * p.y;
  }
  return sum / 2;
}
