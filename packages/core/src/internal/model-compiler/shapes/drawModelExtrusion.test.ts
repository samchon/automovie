import { nclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieModelShapeExtrusion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { drawModelExtrusion } from "./drawModelExtrusion";
import { formModelExtrusion } from "./formModelExtrusion";

/** A round frame with a round opening and a split throat below it. */
const RACKET: IAutoMovieModelShapeExtrusion = {
  type: "extrusion",
  outer: [
    {
      center: { x: 0, y: 0 },
      radii: { x: 0.14, y: 0.17 },
      from: -45,
      to: 225,
      segments: 24,
    },
    { x: -0.01, y: -0.35 },
    { x: 0.01, y: -0.35 },
  ],
  holes: [
    [
      {
        center: { x: 0, y: 0 },
        radii: { x: 0.12, y: 0.15 },
        from: 0,
        to: 360,
        segments: 32,
      },
    ],
    [
      { x: 0.005, y: -0.3 },
      { x: 0.05, y: -0.18 },
      { x: -0.05, y: -0.18 },
      { x: -0.005, y: -0.3 },
    ],
  ],
  depth: 0.02,
};

function mesh(shape: IAutoMovieModelShapeExtrusion): IAutoMovieMesh {
  return (drawModelExtrusion(shape).drawn as { mesh: IAutoMovieMesh }).mesh;
}

/** Signed volume by tetrahedra from the origin, positive when faces look out. */
function volume({ positions, indices }: IAutoMovieMesh): number {
  let sum: number = 0;
  for (let i: number = 0; i < indices!.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) =>
      [0, 1, 2].map((axis) => positions[3 * indices![i + k]! + axis]!),
    ) as [number[], number[], number[]];
    sum +=
      (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) -
        a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) +
        a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) /
      6;
  }
  return sum;
}

describe("drawModelExtrusion", () => {
  it("encloses what its cells fill, without giving it a cell", () => {
    assert.equal(drawModelExtrusion(RACKET).solids.length, 0);
    const cells: number = formModelExtrusion(RACKET).reduce(
      (sum, solid): number => sum + solid.volume,
      0,
    );
    assert.ok(nclose(volume(mesh(RACKET)), cells, 1e-12));
  });

  it("is closed and shows no wall inside the frame", () => {
    const { positions, indices } = mesh(RACKET);
    const key = (vertex: number): string =>
      [0, 1, 2].map((axis) => positions[3 * vertex + axis]).join();
    const edges: Map<string, number> = new Map();
    for (let i: number = 0; i < indices!.length; i += 3)
      for (let k: number = 0; k < 3; ++k) {
        const a: string = key(indices![i + k]!);
        const b: string = key(indices![i + ((k + 1) % 3)]!);
        edges.set(`${a}>${b}`, (edges.get(`${a}>${b}`) ?? 0) + 1);
      }
    for (const [edge, count] of edges) {
      assert.equal(count, 1);
      assert.equal(edges.get(edge.split(">").reverse().join(">")), 1);
    }
  });

  it("refuses no depth and an opening outside the frame", () => {
    assert.throws(() => drawModelExtrusion({ ...RACKET, depth: 0 }));
    const apart = [
      { x: 2, y: 0 },
      { x: 2.1, y: 0 },
      { x: 2, y: 0.1 },
    ];
    assert.throws(() => drawModelExtrusion({ ...RACKET, holes: [apart] }));
  });
});
