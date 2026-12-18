import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { createInteractionMeshRows } from "./createInteractionMeshRows";

describe("createInteractionMeshRows", () => {
  // The corners of an octahedron and its middle, split between two members.
  const places: readonly IAutoMovieVector3[] = [
    { x: 0.5, y: 0, z: 0 },
    { x: -0.5, y: 0, z: 0 },
    { x: 0, y: 0.5, z: 0 },
    { x: 0, y: -0.5, z: 0 },
    { x: 0, y: 0, z: 0.5 },
    { x: 0, y: 0, z: -0.5 },
    { x: 0.02, y: 0.01, z: 0.03 },
  ];
  const rows: readonly IMotionGroupTerm.IPointRow[] = createInteractionMeshRows(
    places.map((place: IAutoMovieVector3, i: number) => ({
      member: i % 2,
      link: `${i}`,
      place,
    })),
  );

  /** Each sum's distance from its target with the points placed. */
  function misses(placed: readonly IAutoMovieVector3[]): readonly number[] {
    return rows.map(({ entries, target }: IMotionGroupTerm.IPointRow): number =>
      AutoMovieCoreVector3.distance(
        entries.reduce(
          (sum: IAutoMovieVector3, { link, weight }): IAutoMovieVector3 =>
            AutoMovieCoreVector3.addScaled(sum, placed[Number(link)]!, weight),
          { x: 0, y: 0, z: 0 },
        ),
        target,
      ),
    );
  }

  test("points that keep their places or move together keep their relations", () => {
    assert.equal(rows.length, places.length);
    for (const shift of [
      { x: 0, y: 0, z: 0 },
      { x: 3, y: -1, z: 2 },
    ])
      for (const miss of misses(
        places.map((place: IAutoMovieVector3) =>
          AutoMovieCoreVector3.add(place, shift),
        ),
      ))
        assert.ok(miss < 1e-12);
  });

  test("a point that leaves its neighbours breaks its own relation the most", () => {
    const moved: readonly number[] = misses(
      places.map((place: IAutoMovieVector3, i: number) =>
        i === 6 ? AutoMovieCoreVector3.add(place, { x: 0.1, y: 0, z: 0 }) : place,
      ),
    );
    assert.ok(Math.abs(moved[6]! - 0.1) < 1e-12);
    for (const other of moved.slice(0, 6))
      assert.ok(other > 0 && other < moved[6]!);
  });
});
