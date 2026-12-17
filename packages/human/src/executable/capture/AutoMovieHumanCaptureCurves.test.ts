import type { IAutoMovieHumanConstruction } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanCaptureCurves } from "./AutoMovieHumanCaptureCurves";

test("the full grid draws every station and all 48 rails on both sides", () => {
  const members: IAutoMovieHumanConstruction.IMember[] = [false, true].map((mirrored) => {
    const knots = mirrored ? [0, 7, 18] : [0, 12, 16];
    const z = mirrored ? 25 : 0;
    const radius = mirrored ? 8 : 15;
    return {
      mirrored,
      family: {
        name: mirrored ? "limb" : "trunk",
        centres: [[0, 0, z], [0, knots.at(-1)!, z]],
        halves: [],
        up: [1, 0, 0],
        knots,
        layout: {
          mirror: false,
          anchors: [
            { kind: "u", mid: false, guide: true },
            { kind: "v", mid: false, guide: true },
            { kind: "u", mid: false, guide: true },
            { kind: "v", mid: false, guide: true },
          ],
        },
        // Four rational circular arcs in a section normal to the Y axis.
        values: [radius, 0, 0, radius, -radius, 0, 0, -radius,
          ...new Array<number>(4).fill(Math.SQRT2 - 1),
        ].map((value) => knots.map(() => value)),
      },
    };
  });
  const result = AutoMovieHumanCaptureCurves.mark({ person: "subject", members }, true);
  assert.ok(result.success);
  const marks = new Map(result.value.map((mark) => [mark.path, mark.shape]));
  let total: number = 0;
  for (const { family, mirrored } of members) {
    let count: number = 1;
    for (let i: number = 1; i < family.knots.length; ++i)
      count += Math.ceil((family.knots[i]! - family.knots[i - 1]!) / 4);
    for (const suffix of mirrored ? ["", ".mirror"] : [""]) {
      const path: string = `subject/${family.name}${suffix}`;
      for (let i: number = 0; i < count; ++i) {
        const ring = marks.get(`${path}/section/${i}`);
        assert.ok(ring?.type === "polyline" && ring.closed);
        assert.equal(ring.points.length, 48 * 3);
      }
      for (let i: number = 0; i < 48; ++i) {
        const rail = marks.get(`${path}/guide/${i}`);
        assert.ok(rail?.type === "polyline" && !rail.closed);
        assert.equal(rail.points.length, count * 3);
        for (let j = 0; j < count; ++j) {
          const ring = marks.get(`${path}/section/${j}`);
          assert.ok(ring?.type === "polyline");
          assert.deepEqual(rail.points.slice(j * 3, j * 3 + 3), ring.points.slice(i * 3, i * 3 + 3));
        }
      }
      total += count + 48 + 1;
    }
  }
  assert.equal(result.value.length, total);
});
