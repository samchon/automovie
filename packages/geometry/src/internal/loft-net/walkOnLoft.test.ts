import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import type { ILoftChart } from "./ILoftChart";
import { cellOnLoft } from "./cellOnLoft";
import { loftNetSource } from "./loftNetSource";
import { placeOnLoft } from "./placeOnLoft";
import { prepareLoftChart } from "./prepareLoftChart";
import { walkOnLoft } from "./walkOnLoft";

const { cos, sin } = AutoMovieGeometryMath;

test("a blend detail belongs to its own operation in the retained source", () => {
  const source = (outer: boolean): number[] => Array.from(loftNetSource({
    type: "union", radius: 1, ...(outer && { detail: 1 }),
    children: [{
      type: "difference", radius: 1, ...(!outer && { detail: 1 }),
      children: [],
    }],
  }, null));
  assert.notDeepEqual(source(true), source(false));
});

/** A ball of radius 10 with its tips on the y axis. */
const BALL: ILoftChart = prepareLoftChart(prepareLoftSolid({
  detail: 2, start: [0, -10, 0], end: [0, 10, 0],
  rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = 10 * sin(Math.PI * i / 6);
    return [wide * cos(Math.PI * j / 6), -10 * cos(Math.PI * i / 6), wide * sin(Math.PI * j / 6)];
  })),
}));

/** A cup with a thin wall, whose skin turns back at the rim. The row on the rim takes its direction from the longer way inside. */
const CUP: ILoftChart = prepareLoftChart(prepareLoftSolid({
  detail: 1, start: [0, 0, 0], end: [0, 3, 0],
  rows: [[4, 0], [5, 1], [5, 9], [5, 10], [4.8, 6], [4.8, 3.2]].map(([wide, y]) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple =>
    [wide! * cos(Math.PI * j / 6), y!, wide! * sin(Math.PI * j / 6)])),
}));

test("a point beside a rim lies outside, whichever way the normal of the rim leans", () => {
  const start: number = placeOnLoft(CUP, 4, 0).cell;
  let leaning: number = 0;
  const points: readonly AutoMovieVector3Tuple[] = [[7, 12, 0.3], [5.5, 10.2, 0.1], [3, 11, 0.2], [4.9, 13, 0.4], [6, 10, 1.5]];
  for (const point of points) {
    const walked = walkOnLoft(CUP, start, ...point);
    const searched = readLoftSolid({ solid: CUP.solid, root: 0 }, ...point)!;
    assert.ok(walked.distance > 0, `${point.join(", ")}: ${walked.distance}`);
    assert.ok(Math.abs(walked.distance - searched.distance) < 1e-9, `${point.join(", ")}: ${walked.distance} instead of ${searched.distance}`);
    if (walked.normal.reduce((sum, n, a) => sum + n * (point[a]! - walked.at[a]!), 0) < 0) ++leaning;
  }
  assert.ok(leaning > 0, "no normal of the rim leans away from its point, so the case tells nothing");
  // Within the wall.
  assert.ok(walkOnLoft(CUP, start, 4.9, 8, 0).distance < 0);
});

test("a flat coordinate keeps the positive zero of the interpolation sum", () => {
  const normals: Float64Array = BALL.solid.normals.slice();
  for (let i: number = 0; i < normals.length; i += 3) normals[i] = -0;
  const chart: ILoftChart = { ...BALL, solid: { ...BALL.solid, normals } };
  assert.equal(placeOnLoft(chart, 1.3, 0.13).normal[0], 0);
});

test("a walk over a tip and round a ball ends at the place that a search finds", () => {
  const start: number = placeOnLoft(BALL, 4.5, 0).cell;
  const points: readonly AutoMovieVector3Tuple[] = [[-1.5, 11, 0.4], [-4, 10, -3], [-9, 6, 2], [0.3, 12, -2], [-2, -11, 1]];
  for (const point of points) {
    const walked = walkOnLoft(BALL, start, ...point);
    const searched = readLoftSolid({ solid: BALL.solid, root: 0 }, ...point)!;
    assert.ok(Math.abs(walked.distance - searched.distance) < 1e-9, `${point.join(", ")}: ${walked.distance} instead of ${searched.distance}`);
  }
});

test("cellOnLoft matches placeOnLoft.cell across tips and interior without reading positions or normals", () => {
  let vertexReads: number = 0;
  const guardedChart: ILoftChart = {
    ...BALL,
    solid: {
      ...BALL.solid,
      get positions(): Float64Array {
        ++vertexReads;
        return BALL.solid.positions;
      },
      get normals(): Float64Array {
        ++vertexReads;
        return BALL.solid.normals;
      },
    },
  };
  for (const station of [-1, -0.5, 0, 1.3, 2.7, 4, 4.5, 5]) {
    for (const turn of [0, 0.17, 0.5, 0.99, 1.25, -0.2]) {
      const cell: number = cellOnLoft(guardedChart, station, turn);
      assert.equal(vertexReads, 0);
      assert.equal(cell, placeOnLoft(BALL, station, turn).cell);
    }
  }
  // Positive control: placeOnLoft does read positions and normals via standOnLoft.
  placeOnLoft(guardedChart, 2.5, 0.3);
  assert.ok(vertexReads > 0);
});

test("walkOnLoft crosses partial and concave turn rows without trapping or flipping sign", () => {
  // A vertical cylinder that tapers convexly above row 2, with a single-point turn at row 2
  // (like a landmark crease that still splits the loft ring globally) and a concave flare on another solid.
  const radii = [5, 5, 5, 4.2, 3.2];
  const makeTurned = (rList: readonly number[], turns: readonly { readonly row: number; readonly points: readonly number[] }[], corners?: readonly number[]) =>
    prepareLoftChart(prepareLoftSolid({
      detail: 1,
      start: [0, -10, 0],
      end: [0, 14, 0],
      rows: rList.map((wide, i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple =>
        [wide * cos(Math.PI * j / 6), -8 + 5 * i, wide * sin(Math.PI * j / 6)])),
      turns,
      ...(corners ? { corners } : {}),
    }));
  const convexTurn = makeTurned(radii, [{ row: 2, points: [0] }]);
  // Strictly increasing stations and finite placeOnLoft right on the turn station.
  for (let i: number = 1; i < convexTurn.stations.length; ++i)
    assert.ok(convexTurn.stations[i]! > convexTurn.stations[i - 1]!, `non-rising station at ${i}`);
  const onTurn = placeOnLoft(convexTurn, 2, 0.5);
  assert.ok(onTurn.at.every(Number.isFinite));
  assert.equal(cellOnLoft(convexTurn, 2, 0.5), onTurn.cell);

  // Walk UP from below the turn row (station 1.5) to points above the turn row (y > 2) on the smooth opposite side (j = 6, -X).
  const belowCell: number = placeOnLoft(convexTurn, 1.5, 0.5).cell;
  const aboveCell: number = placeOnLoft(convexTurn, 2.5, 0.5).cell;
  const probePoints: readonly AutoMovieVector3Tuple[] = [
    [-5.1, 3.5, 0.2],
    [-4.8, 4.5, -0.3],
    [-4.5, 6.0, 0.1],
    [-3.5, 4.5, 0.2], // inside above turn
    [5.1, 3.5, 0.1], // on turned side (j = 0)
    [-5.3, -1.0, 0.1], // below turn, walked from above
  ];
  for (const point of probePoints) {
    const start: number = point[1] > 2 ? belowCell : aboveCell;
    const walked = walkOnLoft(convexTurn, start, ...point);
    const searched = readLoftSolid({ solid: convexTurn.solid, root: 0 }, ...point)!;
    assert.equal(Math.sign(walked.distance), Math.sign(searched.distance), `${point.join(", ")}: ${walked.distance} vs ${searched.distance}`);
    assert.ok(
      Math.abs(walked.distance - searched.distance) < 1e-9,
      `${point.join(", ")}: walked ${walked.distance} instead of searched ${searched.distance}`,
    );
  }

  // Concave turn + corner: a waist that flares sharply outward above row 2.
  const concaveTurn = makeTurned([5, 5, 5, 8.5, 12], [{ row: 2, points: [0, 3, 6, 9] }], [0, 6]);
  const concaveStart: number = placeOnLoft(concaveTurn, 1.8, 0.25).cell;
  const concaveProbe: AutoMovieVector3Tuple = [0.2, 2.1, 5.4];
  const concaveWalked = walkOnLoft(concaveTurn, concaveStart, ...concaveProbe);
  const concaveSearched = readLoftSolid({ solid: concaveTurn.solid, root: 0 }, ...concaveProbe)!;
  assert.ok(
    Math.abs(concaveWalked.distance - concaveSearched.distance) < 1e-9,
    `concave turn: ${concaveWalked.distance} vs ${concaveSearched.distance}`,
  );

  // Periodic ring loft with a turn at row 0 (wrap seam) and at interior row 2.
  const ring = prepareLoftChart(prepareLoftSolid({
    detail: 1,
    rows: [0, 1, 2, 3].map((i) => {
      const a: number = Math.PI * i / 2;
      const major: number = 10;
      const minor: number = i === 2 ? 2.5 : 2;
      return Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
        const b: number = Math.PI * j / 6;
        const r: number = major + minor * cos(b);
        return [r * cos(a), r * sin(a), minor * sin(b)];
      });
    }),
    turns: [{ row: 0, points: [0] }, { row: 2, points: [0] }],
  }));
  for (let i: number = 1; i < ring.stations.length; ++i)
    assert.ok(ring.stations[i]! > ring.stations[i - 1]!, `ring non-rising station at ${i}`);
  const ringStart: number = placeOnLoft(ring, 3.6, 0).cell;
  const ringProbe: AutoMovieVector3Tuple = [12.3, 1.5, 0.2];
  const ringWalked = walkOnLoft(ring, ringStart, ...ringProbe);
  const ringSearched = readLoftSolid({ solid: ring.solid, root: 0 }, ...ringProbe)!;
  assert.ok(
    Math.abs(ringWalked.distance - ringSearched.distance) < 1e-9,
    `periodic turn: ${ringWalked.distance} vs ${ringSearched.distance}`,
  );

  // Minimum-work control: on a smooth interior cell away from any turn seam, walkOnLoft exits without scanning neighbors.
  let faceAccesses: number = 0;
  let positionReads: number = 0;
  const smoothPlace = placeOnLoft(convexTurn, 0.37, 0.513);
  const smoothStart: number = smoothPlace.cell;
  const countedChart: ILoftChart = {
    ...convexTurn,
    solid: {
      ...convexTurn.solid,
      positions: new Proxy(convexTurn.solid.positions, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++positionReads;
          return Reflect.get(target, key, target);
        },
      }),
    },
    faces: new Proxy(convexTurn.faces, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++faceAccesses;
        return Reflect.get(target, prop, receiver);
      },
    }),
  };
  const smoothPoint: AutoMovieVector3Tuple = [
    smoothPlace.at[0] + 0.1 * smoothPlace.normal[0],
    smoothPlace.at[1] + 0.1 * smoothPlace.normal[1],
    smoothPlace.at[2] + 0.1 * smoothPlace.normal[2],
  ];
  const smoothWalked = walkOnLoft(countedChart, smoothStart, ...smoothPoint);
  assert.ok(smoothWalked.shares.every((w) => w > 1e-3), `expected interior hit, got ${smoothWalked.shares.join(", ")}`);
  assert.ok(Math.abs(smoothWalked.distance - 0.1) < 1e-2);
  assert.equal(faceAccesses, 2, `expected 2 face lookups on smooth interior cell, got ${faceAccesses}`);
  assert.deepEqual(smoothWalked, walkOnLoft(convexTurn, smoothStart, ...smoothPoint));
  // Each of the three corners contributes its three coordinates once.
  assert.ok(positionReads <= 9, `${positionReads} position reads`);
});
