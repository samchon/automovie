import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { insertSolidMeshPointsDescribe } from "./insertSolidMeshPointsDescribe";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

describe("insertSolidMeshPointsDescribe", () => {
  const vertices: ReadonlyMap<number, AutoMovieVector2Tuple> = new Map<number, AutoMovieVector2Tuple>([
    [0, [0, 0]],
    [1, [1, 0]],
    [2, [0, 1]],
  ]);
  const triangles = [{ vertices: [0, 1, 2], lifts: [0, 0, 1] }] as unknown as IAutoMovieSolidMeshPlan.ITriangle[];

  test("appends the inserted point and each located triangle with its signs", () => {
    const text: string = insertSolidMeshPointsDescribe(
      "no cavity",
      vertices,
      triangles,
      [{ index: 0, lift: 1, signs: [1, 0, -1], chart: [[0, 0], [1, 0], [0, 1]] }],
      9,
      [0.25, 0.5],
      2,
      true,
    );
    const [detail, diagnostic] = text.split("; diagnostic=");
    assert.equal(detail, "no cavity");
    assert.deepEqual(JSON.parse(diagnostic!), {
      inserted: { id: 9, chart: [0.25, 0.5] },
      period: 2,
      indexed: true,
      hits: [
        {
          index: 0,
          vertices: [0, 1, 2],
          lifts: [0, 0, 1],
          charts: [
            [0, 0],
            [1, 0],
            [0, 1],
          ],
          lift: 1,
          signs: [1, 0, -1],
          cover: [
            [0, 0],
            [1, 0],
            [0, 1],
          ],
        },
      ],
    });
  });

  test("writes a missing period as null", () => {
    const text: string = insertSolidMeshPointsDescribe("x", vertices, triangles, [], 9, [0, 0], undefined, false);
    assert.equal(text, 'x; diagnostic={"inserted":{"id":9,"chart":[0,0]},"period":null,"indexed":false,"hits":[]}');
  });

  test("spells out overflowed infinite numbers", () => {
    const text: string = insertSolidMeshPointsDescribe("x", vertices, triangles, [], 9, [-Infinity, Infinity], undefined, false);
    assert.equal(text, 'x; diagnostic={"inserted":{"id":9,"chart":["-Infinity","Infinity"]},"period":null,"indexed":false,"hits":[]}');
  });
});
