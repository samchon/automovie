import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalHullEdges } from "./physicalHullEdges";

describe("physicalHullEdges", () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 1, y: 0, z: 0 };
  const c = { x: 0, y: 1, z: 0 };
  const d = { x: 0, y: 0, z: 1 };
  const face = (...loop: (typeof a)[]) =>
    ({ loop }) as unknown as IAutoMoviePhysicalHullFaces.IHull["faces"][number];

  test("walks each loop edge once, closing the loop", () => {
    assert.deepEqual(physicalHullEdges({ faces: [face(a, b, c)] }), [
      [a, b],
      [b, c],
      [c, a],
    ]);
  });

  test("keeps the first walk of an edge two faces share in either direction", () => {
    // Faces abc and bad share ab, walked a->b first and b->a second.
    const edges = physicalHullEdges({ faces: [face(a, b, c), face(b, a, d)] });
    assert.equal(edges.length, 5);
    assert.deepEqual(edges, [
      [a, b],
      [b, c],
      [c, a],
      [a, d],
      [d, b],
    ]);
  });

  test("tells equal coordinates in separate records apart", () => {
    // Shared edges are found by record identity, not by coordinates.
    const copy = { x: 0, y: 0, z: 0 };
    assert.equal(physicalHullEdges({ faces: [face(a, b, c), face(copy, b, d)] }).length, 6);
  });
});
