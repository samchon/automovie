import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { captureEdges } from "./captureEdges";

const HEIGHT = 1;
const FREQUENCY: number = Math.sqrt(V.length(Gravity.down()) / HEIGHT);
/** A square of 20 cm about a place on x. */
const square = (x: number): Vector[] => [-0.1, 0.1].flatMap((dx) => [-0.1, 0.1].map((z) => ({ x: x + dx, y: 0, z })));
/** How far a level direction is open. */
const along = (edges: ReturnType<typeof captureEdges>, x: number, z: number): number =>
  edges.find(({ normal }) => Math.abs(normal.x - x) + Math.abs(normal.z - z) < 1e-12)!.offset;

describe("captureEdges", () => {
  it("keeps to the present support where no bearing comes", () => {
    const now = { points: square(0), height: HEIGHT, time: 1 };
    for (const edges of [captureEdges({ ...now, changes: [], bear: () => null }),
      captureEdges({ ...now, changes: [1.2], bear: () => null })])
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) assert.ok(Math.abs(along(edges, x, z) - 0.1) < 1e-12);
  });

  it("opens towards a coming contact by as much as the body can still reach it, and nowhere else", () => {
    // From the last point that it can reach, a pressure at the edge brings the capture point to the edge of the next set.
    const edges = captureEdges({ points: square(0), height: HEIGHT, time: 1, changes: [1.3], bear: () => square(0.5) });
    const grown: number = Math.exp(FREQUENCY * 0.3);
    assert.ok(Math.abs(0.1 + (along(edges, 1, 0) - 0.1) * grown - 0.6) < 1e-12);
    for (const [x, z] of [[-1, 0], [0, 1], [0, -1]] as const) assert.ok(Math.abs(along(edges, x, z) - 0.1) < 1e-12);
  });

  it("counts a contact behind one that adds nothing", () => {
    const sets = new Map([[1.1, square(-0.2)], [1.2, square(0.8)]]);
    const edges = captureEdges({ points: square(0), height: HEIGHT, time: 1, changes: sets.keys(), bear: (time) => sets.get(time)! });
    // The capture point runs from the pressure of each set in turn and ends at the edge of the last.
    let at: number = along(edges, 1, 0);
    at = 0.1 + (at - 0.1) * Math.exp(FREQUENCY * 0.1);
    at = -0.1 + (at + 0.1) * Math.exp(FREQUENCY * 0.1);
    assert.ok(Math.abs(at - 0.9) < 1e-9, `${at}`);
  });

  it("reads no contact that is too late to matter", () => {
    const read: number[] = [];
    captureEdges({ points: square(0), height: HEIGHT, time: 0, changes: [1, 50, 60], bear(time) {
      read.push(time);
      return square(0.5);
    } });
    assert.deepEqual(read, [1]);
  });
});
