import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { resolveMeshPhysicalVertices } from "./resolveMeshPhysicalVertices";

describe("resolveMeshPhysicalVertices", () => {
  test("delegates to position welding without physical correspondence", () => {
    assert.deepEqual(resolveMeshPhysicalVertices({ positions: [0, 0, 0, 1, 0, 0, 0, 0, 0] }), {
      labels: ["0,0,0", "1,0,0"],
      vertices: [0, 1, 0],
    });
  });

  test("interns source pairs by first render occurrence and keeps them apart from points known by position", () => {
    const resolved = resolveMeshPhysicalVertices({
      // Vertices 0 and 2 share one point; vertex 3 shares that point without a source.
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

  test("reads a run of sources as the single points that it stands for", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0];
    const vertices: (number | null)[] = [3, 1, 2, 4, null];
    const run = resolveMeshPhysicalVertices({
      positions,
      physicalVertices: { sources: [{ domain: "a", id: 0 }, { domain: "b", id: 5, count: 3 }, { domain: "b", id: 5 }], vertices },
    });
    assert.deepEqual(run, resolveMeshPhysicalVertices({
      positions,
      physicalVertices: { sources: [["a", 0], ["b", 5], ["b", 6], ["b", 7], ["b", 5]].map(([domain, id]) => ({ domain: domain as string, id: id as number })), vertices },
    }));
    assert.deepEqual(run, {
      labels: ['source:["b",7]', 'source:["b",5]', 'source:["b",6]', "position:0,0,0"],
      vertices: [0, 1, 2, 1, 3],
    });
    assert.throws(
      () => resolveMeshPhysicalVertices({ positions: [0, 0, 0], physicalVertices: { sources: [{ domain: "b", id: 0, count: 3 }], vertices: [3] } }),
      /resident source reference/,
    );
  });

  test("welds signed zeros without sources and keeps each source domain apart", () => {
    const positions: number[] = [0, 0, 0, -0, 0, 0, 0, 0, 0, 1, 0, 0];
    assert.deepEqual(resolveMeshPhysicalVertices({ positions }), {
      labels: ["0,0,0", "1,0,0"],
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

  test("lets aliases part by their rounding and refuses them farther apart", () => {
    const sources = [{ domain: "fixture", id: 0 }];
    for (const size of [2 ** -40, 1, 2 ** 40]) {
      const alias = (off: number) => resolveMeshPhysicalVertices({ positions: [size, 0, 0, size * (1 + off), 0, 0], physicalVertices: { sources, vertices: [0, 0] } });
      assert.deepEqual(alias(5e-13).vertices, [0, 0]);
      assert.throws(() => alias(5e-12), /physicalVertices/);
    }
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
      /aliases stand at different points/,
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

test("large source identities survive a compact table with unused entries", () => {
  const last: number = Number.MAX_SAFE_INTEGER;
  const points = resolveMeshPhysicalVertices({
    positions: [0, 0, 0, 1, 0, 0, 0, 0, 0],
    physicalVertices: {
      sources: [
        { domain: "a", id: last },
        { domain: "a", id: last - 1 },
        { domain: "a", id: last },
        { domain: "spare", id: 0, count: 4294967297 },
      ],
      vertices: [2, 1, 0],
    },
  });
  assert.deepEqual(points.vertices, [0, 1, 0]);
  assert.deepEqual(points.labels, [`source:["a",${last}]`, `source:["a",${last - 1}]`]);
  for (const bad of [{ domain: " ", id: 0 }, { domain: "a", id: 0, count: 0 }, { domain: "a", id: last, count: 2 }])
    assert.throws(() => resolveMeshPhysicalVertices({
      positions: [], physicalVertices: { sources: [bad], vertices: [] },
    }), /physicalVertices/);
});
