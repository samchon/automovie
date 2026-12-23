import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { resolveMeshPhysicalVertices } from "./resolveMeshPhysicalVertices";

describe("resolveMeshPhysicalVertices", () => {
  test("delegates to position welding without physical correspondence", () => {
    assert.deepEqual(resolveMeshPhysicalVertices({ positions: [0, 0, 0, 1, 0, 0, 0, 0, 0] }), {
      labels: ["0,0,0", "1000000000,0,0"],
      vertices: [0, 1, 0],
    });
  });

  test("interns source pairs by first render occurrence and keeps them apart from cells known by position", () => {
    const resolved = resolveMeshPhysicalVertices({
      // Vertices 0 and 2 share one cell; vertex 3 shares that cell without a source.
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
      physicalVertices: {
        sources: [
          { domain: "cloth", id: 9 },
          { domain: "cloth", id: 2 },
          { domain: "cloth", id: 9 },
        ],
        vertices: [2, 1, 0, null],
      },
    });
    assert.deepEqual(resolved, {
      labels: ['source:["cloth",9]', 'source:["cloth",2]', "position:0,0,0"],
      vertices: [0, 1, 0, 2],
    });
  });

  test("welds signed zeros without sources and keeps each source domain apart", () => {
    const positions: number[] = [0, 0, 0, -0, 0, 0, 0, 0, 0, 1, 0, 0];
    assert.deepEqual(resolveMeshPhysicalVertices({ positions }), {
      labels: ["0,0,0", "1000000000,0,0"],
      vertices: [0, 0, 0, 1],
    });
    const max: number = Number.MAX_SAFE_INTEGER;
    const sources = [
      { domain: "fixture", id: max },
      { domain: "fixture", id: max },
      { domain: "fixture", id: 7 },
      { domain: "another-instance", id: 7 },
    ];
    const first = resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [0, 1, 2, 3] } });
    // Equal pairs share a vertex; the same id in another domain does not.
    assert.deepEqual(first.vertices, [0, 0, 1, 2]);
    first.vertices.fill(42);
    assert.deepEqual(resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [0, 1, 2, 3] } }).vertices, [0, 0, 1, 2]);
    // Undeclared slots fall back to their welded position.
    assert.deepEqual(resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [0, null, null, null] } }).vertices, [0, 1, 1, 2]);
  });

  test("keeps pairs apart whose domain and id would join into one string", () => {
    // "instance/1" with 23 and "instance/12" with 3 both read "instance/123".
    const resolved = resolveMeshPhysicalVertices({
      positions: [0, 0, 0, 0, 0, 0],
      physicalVertices: { sources: [{ domain: "instance/1", id: 23 }, { domain: "instance/12", id: 3 }], vertices: [0, 1] },
    });
    assert.deepEqual(resolved.vertices, [0, 1]);
  });

  test("lets aliases share one weld cell and refuses them one cell apart", () => {
    const sources = [{ domain: "fixture", id: 0 }];
    const cell = (x: number) => resolveMeshPhysicalVertices({ positions: [0, 0, 0, x, 0, 0], physicalVertices: { sources, vertices: [0, 0] } });
    assert.deepEqual(cell(0.49e-9).vertices, [0, 0]);
    assert.throws(() => cell(0.51e-9), /physicalVertices/);
  });

  test("refuses an unsafe id and a reference past the source table", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const sources = [0, 1, 2].map((id: number) => ({ domain: "fixture", id }));
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions, physicalVertices: { sources: [{ domain: "fixture", id: Number.MAX_SAFE_INTEGER + 1 }, ...sources.slice(1)], vertices: [0, 1, 2] } }),
      /physicalVertices/,
    );
    assert.throws(() => resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [3, 1, 2] } }), /physicalVertices/);
  });

  test("refuses separated aliases, foreign references and malformed tables", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0];
    const sources = [{ domain: "cloth", id: 1 }];
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [0, 0] } }),
      /aliases disagree on the coordinate grid/,
    );
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [0, 1] } }),
      /vertices\[1\] must be null or a resident source reference/,
    );
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions, physicalVertices: { sources, vertices: [0] } }),
      /one source reference or null per render vertex/,
    );
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions, physicalVertices: { sources: [{ domain: "cloth", id: -1 }], vertices: [0, null] } }),
      /nonnegative safe integer IDs/,
    );
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions: [0, 0], physicalVertices: { sources, vertices: [] } }),
      /complete XYZ positions/,
    );
  });
});
