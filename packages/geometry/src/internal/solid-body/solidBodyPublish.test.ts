import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidBodyPublish } from "./solidBodyPublish";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";

describe("solidBodyPublish", () => {
  // Vertex 0 is owner A at chart (0.1, 0.2); vertex 1 is owner B at chart (0.3, 0.4).
  const mesh = {
    coordinates: [0, 0.1, 0.2, 1, 0.3, 0.4],
    owners: [{ name: "A" }, { name: "B" }],
  };
  function body(faces: unknown[]): IAutoMovieSolidBody.IBody {
    return { name: "body", mesh, faces } as unknown as IAutoMovieSolidBody.IBody;
  }

  test("publishes each referenced boundary vertex once, from its owner and chart", () => {
    const published = solidBodyPublish(
      body([
        {
          surface: { name: "S" },
          cycles: [{ kind: "outer", vertices: [0, 1, 0], chart: [[0, 0], [1, 1]] }],
          stations: [0, 1, 2],
          phases: [5, 6],
        },
      ]),
    );
    assert.deepEqual(published, {
      name: "body",
      points: [
        { chain: "A", chart: [0.1, 0.2] },
        { chain: "B", chart: [0.3, 0.4] },
      ],
      faces: [
        {
          chain: "S",
          cycles: [{ kind: "outer", points: [0, 1, 0], chart: [[0, 0], [1, 1]] }],
        },
      ],
    });
  });

  test("shares one point identity across faces and across both loop roles", () => {
    const published = solidBodyPublish(
      body([
        {
          surface: { name: "S" },
          cycles: [{ kind: "outer", vertices: [1], chart: [[0, 0]] }],
          stations: [0, 1, 2],
          phases: [5, 6],
          meshLoops: [{ kind: "island", vertices: [0, 1], chart: [[2, 2]] }],
          inverted: true,
        },
        {
          surface: { name: "T" },
          cycles: [{ kind: "outer", vertices: [0], chart: [[3, 3]] }],
          stations: [0, 1],
          phases: [7, 8],
        },
      ]),
    );
    // A face's domain loops are published before its cycles, so they number the points first.
    assert.deepEqual(published.points, [
      { chain: "A", chart: [0.1, 0.2] },
      { chain: "B", chart: [0.3, 0.4] },
    ]);
    assert.deepEqual(published.faces, [
      {
        chain: "S",
        cycles: [{ kind: "outer", points: [1], chart: [[0, 0]] }],
        domainLoops: [{ kind: "island", points: [0, 1], chart: [[2, 2]] }],
        grid: { stations: [0, 2], phases: [5, 6] },
        inverted: true,
      },
      {
        chain: "T",
        cycles: [{ kind: "outer", points: [0], chart: [[3, 3]] }],
      },
    ]);
  });

  test("copies chart coordinates instead of sharing them", () => {
    const chart: [number, number][] = [[4, 4]];
    const published = solidBodyPublish(
      body([{ surface: { name: "S" }, cycles: [{ kind: "outer", vertices: [0], chart }], stations: [0, 1], phases: [0, 1] }]),
    );
    const copy = published.faces[0]!.cycles[0]!.chart;
    assert.deepEqual(copy, chart);
    assert.notEqual(copy, chart);
    assert.notEqual(copy[0], chart[0]);
  });
});
