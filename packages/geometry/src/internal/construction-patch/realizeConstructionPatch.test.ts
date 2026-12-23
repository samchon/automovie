import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPatch,
} from "@automovie/interface";

import { AutoMovieGeometryConstruction } from "../../geometry/construction/AutoMovieGeometryConstruction";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";

type Point = AutoMovieVector3Tuple;
const RADIUS: number = 0.03;

/** A round tube, open at both ends, from a point along a direction. */
function tube(
  name: string,
  from: Point,
  along: Point,
  u: Point,
  radius: number = RADIUS,
): IAutoMovieConstructionNode {
  const v: Point = Vector.cross(u, along);
  const named = ([x, y, z]: Point) => ({ x, y, z });
  return {
    type: "loft",
    name,
    axis: { type: "straight", origin: named(from), u: named(u), v: named(v) },
    loops: [
      {
        name: "skin",
        sections: [0, 0.1].map((station) => ({
          station,
          outline: Array.from({ length: 8 }, (_, k) => ({
            point: [
              radius * Math.cos((k * Math.PI) / 4),
              radius * Math.sin((k * Math.PI) / 4),
            ],
          })),
        })),
      },
    ],
  };
}

function realize(node: IAutoMovieConstructionNode) {
  const { mesh, diagnostics } = AutoMovieGeometryConstruction.realize(
    { name: "body", root: node },
    { chord: 2e-4 },
  );
  const edges: Set<string> = new Set();
  for (let i: number = 0; i < mesh.indices.length; ++i) {
    const next: number = i % 3 === 2 ? i - 2 : i + 1;
    edges.add(`${mesh.indices[i]!},${mesh.indices[next]!}`);
  }
  assert.equal(edges.size, mesh.indices.length, "a directed edge is used twice");
  // Every vertex on an open edge must lie on an end nothing was joined to.
  const open: Point[] = [...edges].flatMap((key) => {
    const [a, b] = key.split(",").map(Number) as [number, number];
    return edges.has(`${b},${a}`)
      ? []
      : [mesh.positions.slice(3 * a, 3 * a + 3) as Point];
  });
  assert.equal(
    new Set(mesh.indices).size,
    mesh.positions.length / 3,
    "a vertex belongs to no triangle",
  );
  return { mesh, open, diagnostics };
}

const patch = (
  change: Partial<IAutoMovieConstructionPatch>,
): IAutoMovieConstructionPatch => ({
  type: "patch",
  name: "fill",
  parts: [tube("a", [0, 0, 0], [0, 0, 1], [1, 0, 0])],
  boundaries: [],
  deviation: 5e-4,
  vertices: 5000,
  ...change,
});

describe("realizeConstructionPatch", () => {
  test("bridges two tubes in one line with the same tube", () => {
    const { mesh, open, diagnostics } = realize(
      patch({
        parts: [
          tube("a", [0, 0, 0], [0, 0, 1], [1, 0, 0]),
          tube("b", [0, 0, 0.16], [0, 0, 1], [1, 0, 0]),
        ],
        boundaries: [
          { type: "end", face: "a/skin.0", end: "top", insets: [0], keep: "curvature" },
          { type: "end", face: "b/skin.0", end: "bottom", insets: [0.01], keep: "curvature" },
        ],
      }),
    );
    assert.deepEqual(diagnostics, []);
    for (const p of open) assert.ok(p[2] < 1e-9 || p[2] > 0.26 - 1e-9);
    for (let i: number = 0; i < mesh.positions.length; i += 3)
      assert.ok(
        Math.abs(
          Math.hypot(mesh.positions[i]!, mesh.positions[i + 1]!) - RADIUS,
        ) < 5e-4,
      );
  });

  test("joins a tube into the side of another through a loop on its face", () => {
    const hole = Array.from({ length: 12 }, (_, k) => ({
      station: 0.05 + 0.02 * Math.cos((k * Math.PI) / 6),
      phase: Math.asin((0.02 * Math.sin((k * Math.PI) / 6)) / RADIUS),
    }));
    for (const keep of ["position", "tangent"] as const) {
      const { open, diagnostics } = realize(
        patch({
          parts: [
            tube("a", [0, 0, 0], [0, 0, 1], [1, 0, 0]),
            tube("b", [0.05, 0, 0.05], [1, 0, 0], [0, 1, 0], 0.014),
          ],
          boundaries: [
            {
              type: "loop",
              face: "a/skin.0",
              points: hole,
              keep,
              stretches: [{ from: 1, to: 2, keep: "position" }],
            },
            { type: "end", face: "b/skin.0", end: "bottom", insets: [0], keep: "tangent" },
          ],
        }),
      );
      assert.deepEqual(diagnostics, []);
      for (const p of open)
        assert.ok(p[2] < 1e-9 || p[2] > 0.1 - 1e-9 || p[0] > 0.15 - 1e-9);
    }
  });

  test("leaves the parts whole when the patch cannot be laid", () => {
    const whole = realize(tube("a", [0, 0, 0], [0, 0, 1], [1, 0, 0]));
    const { mesh, diagnostics } = realize(
      patch({
        boundaries: [
          { type: "end", face: "a/skin.0", end: "top", insets: [0.2], keep: "tangent" },
        ],
      }),
    );
    assert.equal(diagnostics.length, 1);
    assert.match(diagnostics[0]!.detail, /leaves its face/);
    assert.deepEqual(mesh.indices, whole.mesh.indices);
  });

  test("rejects a face outside its parts", () => {
    assert.throws(
      () =>
        realize(
          patch({
            boundaries: [
              { type: "end", face: "b/skin.0", end: "top", insets: [0], keep: "tangent" },
            ],
          }),
        ),
      /b\/skin\.0 is not a face of its subtree/,
    );
  });
});
