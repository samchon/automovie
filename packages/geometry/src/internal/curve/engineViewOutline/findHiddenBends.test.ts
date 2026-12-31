import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { value } from "../engineViewOutlineRead/value";
import { create } from "./create";
import { findHiddenBends } from "./findHiddenBends";

/** An outline through the values at the stations, with the given derivatives over its whole span. */
function outlineOf(
  points: readonly (readonly [station: number, value: number, first?: number, second?: number])[],
  parameter?: IAutoMovieConstructionOutlineParameter,
): IAutoMovieViewOutline.IOutline {
  const knots: IAutoMovieViewPart.IKnot[] = points.map(([station, height, first, second], i) => ({
    site: `k${i}`,
    station,
    value: height,
    ...(first === undefined ? {} : { jet: { first, second: second ?? null } }),
  }));
  return requireGeometryValue(create(parameter === undefined ? { knots } : { knots, parameter }));
}

/** Farthest that an outline lies from the cubic of the station through both ends and quarters of a stretch. */
function hidden(outline: IAutoMovieViewOutline.IOutline, start: number, end: number): number {
  const read = (share: number): number =>
    requireGeometryValue(value(outline, start + (end - start) * share));
  const nodes = [0, 0.25, 0.75, 1].map((share) => [share, read(share)] as const);
  let most: number = 0;
  for (let k: number = 0; k <= 96; ++k) {
    // Closer together at the ends, where a root is steepest.
    const share: number = (1 - Math.cos((Math.PI * k) / 96)) / 2;
    const cubic: number = nodes.reduce(
      (sum, [here, height]) => sum + nodes.reduce(
        (product, [there]) => (there === here ? product : (product * (share - there)) / (here - there)),
        height,
      ),
      0,
    );
    most = Math.max(most, Math.abs(read(share) - cubic));
  }
  return most;
}

describe("findHiddenBends", () => {
  const cases: readonly [name: string, outline: IAutoMovieViewOutline.IOutline, from: number, to: number][] = [
    ["a quintic of the station", outlineOf([[0, 0, 0, 0], [400, 300, 0, 0]]), 0, 400],
    ["a part of a quintic of the station", outlineOf([[0, 0, 0, 0], [400, 300, 0, 0]]), 130, 390],
    ["a natural outline over a root from its pole", outlineOf([[0, 0], [90, 60], [250, 100], [400, 80]], { type: "root", end: "bottom", pole: 0 }), 0, 400],
    ["a quintic over a root up to its pole", outlineOf([[0, 80, 10, -300], [400, 0, -120, 90]], { type: "root", end: "top", pole: 400 }), 0, 400],
    ["an outline over a root whose pole lies outside", outlineOf([[1, 5], [90, 60], [400, 100]], { type: "root", end: "bottom", pole: 0 }), 1, 400],
    ["the tangent of an outline over a root beyond its knots", outlineOf([[100, 10], [150, 60]], { type: "root", end: "bottom", pole: 0 }), 0, 400],
    ["a natural outline over an angle", outlineOf([[0, 0], [90, 60], [250, 100], [400, 0]], { type: "angle", bottom: 0, top: 400 }), 0, 400],
    ["one span of a quintic from pole to pole", outlineOf([[0, 0, 70, 300], [400, 90, 70, -200]], { type: "angle", bottom: 0, top: 400 }), 0, 400],
    ["the tangents of an outline over an angle beyond its knots", outlineOf([[100, 10], [150, 60], [300, 20]], { type: "angle", bottom: 0, top: 400 }), 0, 400],
    ["stations just past both poles of an angle", outlineOf([[0, 0], [90, 60], [400, 0]], { type: "angle", bottom: 0, top: 400 }), -1, 401],
  ];

  test.each(cases)("leaves %s within the limit of a cubic in every stretch", (_, outline, from, to) => {
    for (const within of [1, 1 / 6]) {
      const bends: number[] = findHiddenBends(outline, from, to, within);
      const stations: number[] = [...new Set([from, ...bends, ...outline.knots.map(({ station }) => station), to])]
        .filter((station) => station >= from && station <= to)
        .sort((a, b) => a - b);
      // Without the stations the cubic hides more than the limit.
      assert.ok(hidden(outline, from, to) > within);
      for (const [i, end] of stations.slice(1).entries()) {
        const start: number = stations[i]!;
        // A stretch keeps the limit in any part of it too, as the rows of a wall read it.
        for (const [a, b] of [[0, 1], [0, 0.3], [0.2, 0.7], [0.55, 1]] as const) {
          const miss: number = hidden(outline, start + (end - start) * a, start + (end - start) * b);
          assert.ok(miss <= within * (1 + 1e-9), `${miss} between ${start} and ${end}`);
        }
      }
      // The bound may ask for more than is needed, but not without measure.
      assert.ok(bends.length <= 48, `${bends.length} stations`);
    }
  });

  test("needs nothing where the outline is a cubic of the station", () => {
    assert.deepEqual(findHiddenBends(outlineOf([[0, 0], [90, 60], [400, 0]]), 0, 400, 1e-3), []);
    // 300 t^3 - 200 t^2 + 50 t as a quintic, whose last two powers are rounding.
    assert.deepEqual(findHiddenBends(outlineOf([[0, 0, 50, -400], [400, 150, 550, 1400]]), 0, 400, 1e-3), []);
    // The square of the root is the station.
    const square = outlineOf([[0, 0, 0, 200], [400, 100, 200, 200]], { type: "root", end: "bottom", pole: 0 });
    assert.ok(hidden(square, 0, 400) <= 1e-12);
    assert.deepEqual(findHiddenBends(outlineOf([[0, 7], [400, 7]], { type: "angle", bottom: 0, top: 400 }), 0, 400, 1e-3).filter((s) => s > 0 && s < 400), []);
  });
});
