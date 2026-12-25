import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { solidMeshIncidenceInsert } from "./solidMeshIncidenceInsert";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";

type ISolidMeshIncidenceState = AutoMovieGeometrySolidMeshOperations.ISolidMeshIncidenceState;
const solidMeshIncidencePrepare = AutoMovieGeometrySolidMeshOperations.solidMeshIncidencePrepare;

const period: number = 2 * Math.PI;

/* Segments between consecutive IDs of each closed ring, unlifted. */
function rings(...ids: number[][]): IAutoMovieSolidMeshConstraints.ISegment[] {
  return ids.flatMap((ring: number[]): IAutoMovieSolidMeshConstraints.ISegment[] =>
    ring.map((a: number, k: number): IAutoMovieSolidMeshConstraints.ISegment => ({
      a,
      b: ring[(k + 1) % ring.length]!,
      turn: 0,
    })),
  );
}

/* An outer square around two square holes, and one vertex on no segment. */
const planar: Map<number, readonly [number, number]> = new Map([
  [0, [0, 0]], [1, [4, 0]], [2, [4, 4]], [3, [0, 4]],
  [4, [1, 1]], [5, [1, 2]], [6, [2, 2]], [7, [2, 1]],
  [8, [2.5, 2.5]], [9, [2.5, 3.5]], [10, [3.5, 3.5]], [11, [3.5, 2.5]],
  [12, [3, 0.5]],
]);
const planarRings: IAutoMovieSolidMeshConstraints.ISegment[] = rings([0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]);

/* Two periodic cycles at u = 0 and u = 1, each closing with one turn, around a square hole. */
const band: Map<number, readonly [number, number]> = new Map([
  [0, [0, 0]], [1, [0, period / 4]], [2, [0, period / 2]], [3, [0, (3 * period) / 4]],
  [4, [1, 0]], [5, [1, period / 4]], [6, [1, period / 2]], [7, [1, (3 * period) / 4]],
  [8, [0.4, period / 2 - 0.2]], [9, [0.4, period / 2 + 0.2]],
  [10, [0.6, period / 2 + 0.2]], [11, [0.6, period / 2 - 0.2]],
]);
const bandRings: IAutoMovieSolidMeshConstraints.ISegment[] = rings([0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]).map(
  (segment: IAutoMovieSolidMeshConstraints.ISegment): IAutoMovieSolidMeshConstraints.ISegment =>
    (segment.a === 3 && segment.b === 0) || (segment.a === 7 && segment.b === 4) ? { ...segment, turn: 1 } : segment,
);

/* Prepared incidence of `segments`, which must succeed. */
function prepared(
  vertices: ReadonlyMap<number, readonly [number, number]>,
  segments: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  span?: number,
): ISolidMeshIncidenceState {
  const read: IAutoMovieResult<ISolidMeshIncidenceState, IAutoMovieGeometryError, null> =
    solidMeshIncidencePrepare(vertices, segments, span);
  assert(read.success);
  return read.value;
}

describe("solidMeshIncidenceInsert", () => {
  test("splices walks into the state a full read gives after each segment", () => {
    const cases: {
      label: string;
      vertices: ReadonlyMap<number, readonly [number, number]>;
      segments: IAutoMovieSolidMeshConstraints.ISegment[];
      inserts: IAutoMovieSolidMeshConstraints.ISegment[];
      period?: number;
    }[] = [
      {
        label: "planar",
        vertices: planar,
        segments: planarRings,
        inserts: [
          { a: 4, b: 0, turn: 0 }, // joins a hole to the square
          { a: 8, b: 6, turn: 0 }, // joins the other hole; vertex 6 branches
          { a: 3, b: 9, turn: 0 }, // splits one walk in two
          { a: 7, b: 11, turn: 0 }, // splits again
          { a: 12, b: 1, turn: 0 }, // dangles from a vertex with no segment
        ],
      },
      {
        label: "periodic",
        vertices: band,
        segments: bandRings,
        period,
        inserts: [
          { a: 0, b: 4, turn: 0 }, // joins the two cycles
          { a: 8, b: 2, turn: 0 }, // joins the hole
          { a: 3, b: 4, turn: 1 }, // crosses the seam
        ],
      },
    ];
    for (const { label, vertices, segments, inserts, period: span } of cases) {
      let state: ISolidMeshIncidenceState = prepared(vertices, segments, span);
      const all: IAutoMovieSolidMeshConstraints.ISegment[] = [...segments];
      for (const segment of inserts) {
        const inserted: ISolidMeshIncidenceState | null = solidMeshIncidenceInsert(vertices, state, segment, span);
        assert(inserted !== null, `${label} ${segment.a}/${segment.b}`);
        all.push(segment);
        assert.deepEqual(inserted, prepared(vertices, all, span), `${label} ${segment.a}/${segment.b}`);
        state = inserted;
      }
    }
  });

  test("leaves to the full read each segment it must refuse", () => {
    const joined: IAutoMovieSolidMeshConstraints.ISegment[] = [...planarRings, { a: 4, b: 0, turn: 0 }];
    for (const segment of [
      { a: 5, b: 5, turn: 0 }, // a loop
      { a: 0, b: 99, turn: 0 }, // a missing endpoint
      { a: 0, b: 6, turn: 1 }, // a turn without a period
      { a: 0, b: 6, turn: 0 }, // collinear beyond the existing 0/4
    ]) {
      const label: string = JSON.stringify(segment);
      assert.equal(solidMeshIncidenceInsert(planar, prepared(planar, joined), segment), null, label);
      assert.equal(solidMeshIncidencePrepare(planar, [...joined, segment]).success, false, label);
    }
  });
});
