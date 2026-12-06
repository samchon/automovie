import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { resolveMeshPhysicalVertices } from "./resolveMeshPhysicalVertices";

describe("resolveMeshPhysicalVertices", () => {
  test("delegates to position welding without physical correspondence", () => {
    assert.deepEqual(resolveMeshPhysicalVertices({ positions: [0, 0, 0, 1, 0, 0, 0, 0, 0] }), {
      labels: ["0,0,0", "1000000000,0,0"],
      vertices: [0, 1, 0],
    });
  });

  test("interns source pairs by first render occurrence and keeps them apart from legacy cells", () => {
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
      labels: ['source:["cloth",9]', 'source:["cloth",2]', "legacy:0,0,0"],
      vertices: [0, 1, 0, 2],
    });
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
