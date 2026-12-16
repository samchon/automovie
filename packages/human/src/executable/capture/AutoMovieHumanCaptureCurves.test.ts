import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanCaptureCurves } from "./AutoMovieHumanCaptureCurves";
import { HUMAN_CAPTURE_PEOPLE } from "./HUMAN_CAPTURE_PEOPLE";

test("the full grid draws every station and all 48 rails on both sides", () => {
  const { members } = HUMAN_CAPTURE_PEOPLE.f1!;
  const result = AutoMovieHumanCaptureCurves.mark({ person: "f1", members }, true);
  assert.ok(result.success);
  const marks = new Map(result.value.map((mark) => [mark.path, mark.shape]));
  let total: number = 0;
  for (const { family, mirrored } of members) {
    let count: number = 1;
    for (let i: number = 1; i < family.knots.length; ++i)
      count += Math.ceil((family.knots[i]! - family.knots[i - 1]!) / 4);
    for (const suffix of mirrored ? ["", ".mirror"] : [""]) {
      const path: string = `f1/${family.name}${suffix}`;
      for (let i: number = 0; i < count; ++i) {
        const ring = marks.get(`${path}/section/${i}`);
        assert.ok(ring?.type === "polyline" && ring.closed);
        assert.equal(ring.points.length, 48 * 3);
      }
      for (let i: number = 0; i < 48; ++i) {
        const rail = marks.get(`${path}/guide/${i}`);
        assert.ok(rail?.type === "polyline" && !rail.closed);
        assert.equal(rail.points.length, count * 3);
      }
      total += count + 48 + 1;
    }
  }
  assert.equal(result.value.length, total);
});
