import type { AutoMovieVector3Tuple, IAutoMovieContourLoft64, IAutoMovieContourLoftEmission64, IAutoMovieContourLoftSink64 } from "@automovie/interface";

import { contourStripOracle as O } from "../../../../../../tooling/test-runner/src/support/engine/contourStripOracle";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { generateContourLoft64 } from "./generateContourLoft64";

const rectangle = (y: number): O.V[] => [
  [-3, y, -1.5],
  [3, y, -1.5],
  [3, y, 1.5],
  [-3, y, 1.5],
];
const prism = (group: IAutoMovieContourLoft64.IInterval["groups"][number]): IAutoMovieContourLoft64 => ({
  sections: [0, 3].map((y: number, i: number): IAutoMovieContourLoft64.ISection => ({
    coordinateMm: y,
    loops: [{ curve: O.curve(`prism-${i}`, rectangle(y)), winding: 1 }],
  })),
  events: [],
  intervals: [{ beforeMm: 0, afterMm: 3, groups: [group] }],
  chordToleranceMm: 0.25,
});
const SUPPORTED = { before: [0], after: [0], supported: true, reason: null } as const;

interface IRecord {
  vertices: number[];
  triangles: [number, number, number][];
  rings: [string, number[]][];
}
const record = (): [IRecord, IAutoMovieContourLoftSink64] => {
  const out: IRecord = { vertices: [], triangles: [], rings: [] };
  return [
    out,
    {
      vertex: (index: number): void => {
        out.vertices.push(index);
      },
      triangle: (a: number, b: number, c: number): void => {
        out.triangles.push([a, b, c]);
      },
      construction: (id: string, points: readonly Readonly<AutoMovieVector3Tuple>[], phase): void => {
        const corners: number[] = rectangle(points[0]![1]).map((corner: O.V): number => {
          const at = points.find((p) => p.every((x: number, k: number): boolean => x === corner[k]));
          return at === undefined ? NaN : phase(at);
        });
        out.rings.push([id, corners]);
      },
    },
  ];
};

describe("generateContourLoft64", () => {
  test("delivers vertices in index order, triangles over them and every ring with its phases", () => {
    const [out, sink] = record();
    const emitted: IAutoMovieContourLoftEmission64 = generateContourLoft64(prism(SUPPORTED), sink);
    assert.deepEqual(emitted.unresolved, []);
    assert.deepEqual(out.vertices, Array.from({ length: emitted.vertices }, (_: unknown, i: number): number => i));
    assert.equal(out.triangles.length, emitted.triangles);
    assert.ok(out.triangles.flat().every((i: number): boolean => i < emitted.vertices));
    assert.deepEqual(emitted.primitiveRanges!.map((r) => [r.firstTriangle, r.triangleCount]), [[0, emitted.triangles]]);
    // Each unit phase interval spans one rectangle side, so the corners sit at phases 0..3.
    assert.deepEqual(out.rings, [
      ["prism-0.section.0.loop.0", [0, 1, 2, 3]],
      ["prism-1.section.1.loop.0", [0, 1, 2, 3]],
    ]);
  });

  test("leaves a declared unsupported group unresolved without tiles", () => {
    const [out, sink] = record();
    const emitted = generateContourLoft64(prism({ before: [0], after: [0], supported: false, reason: "declared gap" }), sink);
    assert.equal(emitted.unresolved.length, 1);
    const [entry] = emitted.unresolved;
    assert.deepEqual([entry!.beforeMm, entry!.afterMm, entry!.incoming, entry!.outgoing], [0, 3, 1, 1]);
    const reason: string | undefined = entry!.reason;
    assert.ok(reason !== undefined);
    assert.match(reason, /declared gap/);
    assert.deepEqual(out.triangles, []);
  });

  test("rethrows a sink failure instead of recording it", () => {
    const [, sink] = record();
    assert.throws(
      () =>
        generateContourLoft64(prism(SUPPORTED), {
          ...sink,
          vertex: (): void => {
            throw new Error("sink full");
          },
        }),
      /sink full/,
    );
  });
});
