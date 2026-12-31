import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { tessellateContourStrip64 } from "./tessellateContourStrip64";

describe("tessellateContourStrip64", () => {
  test("joins opposing contours with constrained, nondegenerate strip triangles", (): void => {
    type Observation = Omit<
      NonNullable<IAutoMovieContourLoft64.IResult["stripObservations"]>[number],
      "beforeMm" | "afterMm" | "group"
    >;

    function strip(
      a: contourStripOracle.V[],
      b: contourStripOracle.V[],
      identity?: (p: contourStripOracle.V) => string | undefined,
    ) {
      const tiles: contourStripOracle.Triangle[] = [];
      let record: Observation | undefined;
      tessellateContourStrip64(
        a,
        b,
        (p: contourStripOracle.V, q: contourStripOracle.V, r: contourStripOracle.V): void => {
          tiles.push([p, q, r]);
        },
        identity,
        (o: Observation): void => {
          record = o;
        },
      );
      return { tiles, record };
    }
    function near(x: number, y: number, e: number): boolean {
      return Math.abs(x - y) <= e;
    }

    for (const [n, m, height, count] of [
      [3, 3, 1, 20],
      [3, 4, 0.25, 35],
      [4, 5, 0.0001, 126],
    ] satisfies [number, number, number, number][])
      for (const scale of [2 ** -12, 1, 2 ** 12])
        for (const reversed of [false, true]) {
          const label: string = `${n}/${m}/${scale}/${reversed}`;
          // One doubled radius gives the seam a unique exterior.
          const a: contourStripOracle.V[] = contourStripOracle.polygon(n, 0, scale).map(
            (p: contourStripOracle.V, i: number): contourStripOracle.V => [p[0] * (i === 0 ? 2 : 1), p[1], p[2]],
          );
          const b: contourStripOracle.V[] = contourStripOracle.polygon(m, height * scale, scale, 0.07);
          if (reversed) {
            a.reverse();
            b.reverse();
          }
          b.push(...b.splice(0, 1));
          const before: string = JSON.stringify([a, b]);
          const expected = contourStripOracle.minimum(a, b);
          const unscaled = contourStripOracle.minimum(
            a.map((p: contourStripOracle.V): contourStripOracle.V => [p[0] / scale, p[1] / scale, p[2] / scale]),
            b.map((p: contourStripOracle.V): contourStripOracle.V => [p[0] / scale, p[1] / scale, p[2] / scale]),
          );
          const tolerance: number =
            expected.area * Number.EPSILON * 512 * (n + m);
          assert.deepStrictEqual(expected.visited, count, `${label} paths`);
          assert(
            expected.admitted > 0 && expected.admitted < count,
            `${label} incidence`,
          );
          assert(
            near(expected.area, unscaled.area * scale * scale, tolerance),
            `${label} scaling`,
          );
          const { tiles, record } = strip(a, b);
          assert(
            near(contourStripOracle.area(tiles), expected.area, tolerance),
            `${label} minimum`,
          );
          assert(contourStripOracle.admits(a, b, tiles), `${label} admissible`);
          assert.deepStrictEqual(tiles.length, n + m, `${label} count`);
          assert(
            record !== undefined && record.qualified,
            `${label} qualified`,
          );
          const again: contourStripOracle.Triangle[] = strip(a, b).tiles;
          assert(
            again.length === tiles.length &&
              again.every((t: contourStripOracle.Triangle, i: number): boolean =>
                t.every((p: contourStripOracle.V, k: number): boolean => p === tiles[i]![k]),
              ),
            `${label} identities`,
          );
          assert.deepStrictEqual(
            JSON.stringify([a, b]),
            before,
            `${label} inputs kept`,
          );
        }

    const square: contourStripOracle.V[] = contourStripOracle.polygon(4, 0);
    const turned: contourStripOracle.V[] = contourStripOracle.polygon(5, 0.0001, 1, 0.07);
    const close: contourStripOracle.Triangle[] = strip(square, turned).tiles;
    assert(
      contourStripOracle.admits(square, turned, close) &&
        close.some((first: contourStripOracle.Triangle, i: number): boolean =>
          close.slice(i + 1).some((second: contourStripOracle.Triangle): boolean => {
            if (
              first.filter((p: contourStripOracle.V): boolean => second.includes(p)).length !== 2
            )
              return false;
            const u: contourStripOracle.V = contourStripOracle.normal(first);
            const v: contourStripOracle.V = contourStripOracle.normal(second);
            return u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0;
          }),
        ),
      "opposing neighbours",
    );

    const left: contourStripOracle.V[] = contourStripOracle.polygon(3, 0, 0.5, 0.03, -2);
    const right: contourStripOracle.V[] = contourStripOracle.polygon(3, 0, 0.5, 0, 2);
    const branch: contourStripOracle.V[] = [...left, left[0]!, ...right, right[0]!];
    const upper: contourStripOracle.V[] = contourStripOracle.polygon(3, 2, 5);
    const optimum = contourStripOracle.minimum(branch, upper);
    const slit = strip(branch, upper);
    assert.deepStrictEqual(optimum.visited, 165, "slit paths");
    assert(
      slit.record !== undefined &&
        slit.record.qualified &&
        contourStripOracle.admits(branch, upper, slit.tiles),
      `slit qualified: ${JSON.stringify(slit.record)}`,
    );
    assert(
      optimum.admitted > 0 &&
        near(
          contourStripOracle.area(slit.tiles),
          optimum.area,
          optimum.area * Number.EPSILON * 512 * 11,
        ),
      "slit area",
    );
    assert.ok(slit.record.dpCalls <= 4 * (branch.length + 1) * (upper.length + 1));

    const lower: contourStripOracle.V[] = contourStripOracle.polygon(3, 0);
    const top: contourStripOracle.V[] = contourStripOracle.polygon(3, 1);
    const collapsed: contourStripOracle.V[] = [lower[0]!, [...lower[0]!], ...lower.slice(1)];
    const partial = strip(collapsed, top);
    assert(
      partial.tiles.length > 0 &&
        partial.tiles.length < collapsed.length + top.length &&
        partial.tiles.every(
          (t: contourStripOracle.Triangle): boolean => Math.hypot(...contourStripOracle.normal(t)) > 0,
        ),
      "finite tiles",
    );
    assert(
      partial.record !== undefined &&
        !partial.record.qualified &&
        partial.record.diagnostics.some((r: string): boolean =>
          r.includes("zero-length physical edge"),
        ) &&
        partial.record.diagnostics.some((r: string): boolean =>
          r.includes("Zero-area contour primitive count omitted"),
        ),
      "unqualified",
    );

    function silent(run: (emit: () => void) => void, message?: string): boolean {
      let calls: number = 0;
      return (
        throwsError((): void => run((): void => void calls++), message) &&
        calls === 0
      );
    }
    for (const boundary of [
      [],
      [[0, 0, 0]],
      [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
      ],
    ] satisfies contourStripOracle.V[][])
      assert(
        silent((emit) =>
          tessellateContourStrip64(boundary, top, emit),
        ),
        `boundary ${boundary.length}`,
      );
    for (const identity of [
      (): undefined => undefined,
      (): string => "one-point",
    ])
      assert(
        silent(
          (emit) =>
            tessellateContourStrip64(
              lower,
              top,
              emit,
              identity,
            ),
          "identity",
        ),
        "identity refused",
      );
    const points: contourStripOracle.V[] = [...lower, ...top];
    assert(
      contourStripOracle.admits(
        lower,
        top,
        strip(lower, top, (p: contourStripOracle.V): string => `sheet:${points.indexOf(p)}`).tiles,
      ),
      "unique identities",
    );
  });

  test("measures the triangle of each step once, across the seam and over all candidates of the search", (): void => {
    // Count how often the points of the second walk are read.
    const measure = (a: contourStripOracle.V[], b: contourStripOracle.V[], solves?: number): { reads: number; candidates: number } => {
      let reads: number = 0;
      let candidates: number = 0;
      const names: Map<contourStripOracle.V, string> = new Map(a.map((p: contourStripOracle.V): [contourStripOracle.V, string] => [p, p.join()]));
      const watched: contourStripOracle.V[] = b.map((p: contourStripOracle.V): contourStripOracle.V => {
        const point: contourStripOracle.V = new Proxy(p, {
          get(target: contourStripOracle.V, key: string | symbol): unknown {
            if (key === "0") ++reads;
            return Reflect.get(target, key);
          },
        });
        names.set(point, p.join());
        return point;
      });
      tessellateContourStrip64(a, watched, (): void => {}, (p: contourStripOracle.V): string => names.get(p)!, (record): void => {
        candidates = record.dpCalls;
      }, solves);
      return { reads, candidates };
    };
    // The two steps from each of the n m pairs share two points of this walk. The start, the area and the edges of
    // the walk read each point fewer than four times. Measuring the seam again adds 2 (n + m) reads.
    for (const [n, m] of [[6, 8], [12, 16]] as const) {
      const { reads } = measure(contourStripOracle.polygon(n, 0), contourStripOracle.polygon(m, 1, 1, 0.05));
      assert.ok(reads <= 2 * n * m + 4 * m, `${reads} reads at ${n} by ${m}`);
    }
    // These walks share a point. Their strip of least area has a face without area there, so the search goes on.
    const lower: contourStripOracle.V[] = [[2, 0, 0], [-1, 0, 1], [-1, 0, -1]];
    const upper: contourStripOracle.V[] = [[2, 0, 0], [-1, 1, 1], [-1, 1, -1]];
    const [one, two] = [1, 2].map((solves: number) => measure(lower, upper, solves));
    assert.deepEqual([one!.candidates, two!.candidates], [1, 2]);
    assert.ok(two!.reads <= one!.reads, `${two!.reads} reads after ${one!.reads}`);
  });

  test("caches point identities once per vertex instead of re-querying per tile and edge (NM2)", (): void => {
    const a: contourStripOracle.V[] = contourStripOracle.polygon(12, 0, 1);
    const b: contourStripOracle.V[] = contourStripOracle.polygon(12, 1, 1, 0.05);
    const all: contourStripOracle.V[] = [...a, ...b];
    let identityCalls: number = 0;
    let emitted: number = 0;
    tessellateContourStrip64(
      a,
      b,
      (): void => {
        emitted += 1;
      },
      (p: contourStripOracle.V): string => {
        identityCalls += 1;
        return `v:${all.indexOf(p)}`;
      },
    );
    assert.equal(emitted, 24);
    assert.ok(
      identityCalls <= all.length,
      `expected <= ${all.length} identity calls, got ${identityCalls}`,
    );
  });
});
