import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle as O } from "../../test/engine/contourStripOracle";
import { tessellateContourStrip64 } from "./tessellateContourStrip64";

describe("tessellateContourStrip64", () => {
  test("joins opposing contours with constrained, nondegenerate strip triangles", (): void => {
    type Observation = Omit<
      NonNullable<IAutoMovieContourLoft64.IResult["stripObservations"]>[number],
      "beforeMm" | "afterMm" | "group"
    >;

    function strip(
      a: O.V[],
      b: O.V[],
      identity?: (p: O.V) => string | undefined,
    ) {
      const tiles: O.Triangle[] = [];
      let record: Observation | undefined;
      tessellateContourStrip64(
        a,
        b,
        (p: O.V, q: O.V, r: O.V): void => {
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
          const a: O.V[] = O.polygon(n, 0, scale).map(
            (p: O.V, i: number): O.V => [p[0] * (i === 0 ? 2 : 1), p[1], p[2]],
          );
          const b: O.V[] = O.polygon(m, height * scale, scale, 0.07);
          if (reversed) {
            a.reverse();
            b.reverse();
          }
          b.push(...b.splice(0, 1));
          const before: string = JSON.stringify([a, b]);
          const expected = O.minimum(a, b);
          const unscaled = O.minimum(
            a.map((p: O.V): O.V => [p[0] / scale, p[1] / scale, p[2] / scale]),
            b.map((p: O.V): O.V => [p[0] / scale, p[1] / scale, p[2] / scale]),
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
            near(O.area(tiles), expected.area, tolerance),
            `${label} minimum`,
          );
          assert(O.admits(a, b, tiles), `${label} admissible`);
          assert.deepStrictEqual(tiles.length, n + m, `${label} count`);
          assert(
            record !== undefined && record.qualified,
            `${label} qualified`,
          );
          const again: O.Triangle[] = strip(a, b).tiles;
          assert(
            again.length === tiles.length &&
              again.every((t: O.Triangle, i: number): boolean =>
                t.every((p: O.V, k: number): boolean => p === tiles[i]![k]),
              ),
            `${label} identities`,
          );
          assert.deepStrictEqual(
            JSON.stringify([a, b]),
            before,
            `${label} inputs kept`,
          );
        }

    const square: O.V[] = O.polygon(4, 0);
    const turned: O.V[] = O.polygon(5, 0.0001, 1, 0.07);
    const close: O.Triangle[] = strip(square, turned).tiles;
    assert(
      O.admits(square, turned, close) &&
        close.some((first: O.Triangle, i: number): boolean =>
          close.slice(i + 1).some((second: O.Triangle): boolean => {
            if (
              first.filter((p: O.V): boolean => second.includes(p)).length !== 2
            )
              return false;
            const u: O.V = O.normal(first);
            const v: O.V = O.normal(second);
            return u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0;
          }),
        ),
      "opposing neighbours",
    );

    const left: O.V[] = O.polygon(3, 0, 0.5, 0.03, -2);
    const right: O.V[] = O.polygon(3, 0, 0.5, 0, 2);
    const branch: O.V[] = [...left, left[0]!, ...right, right[0]!];
    const upper: O.V[] = O.polygon(3, 2, 5);
    const optimum = O.minimum(branch, upper);
    const slit = strip(branch, upper);
    assert.deepStrictEqual(optimum.visited, 165, "slit paths");
    assert(
      slit.record !== undefined &&
        slit.record.qualified &&
        O.admits(branch, upper, slit.tiles),
      `slit qualified: ${JSON.stringify(slit.record)}`,
    );
    assert(
      optimum.admitted > 0 &&
        near(
          O.area(slit.tiles),
          optimum.area,
          optimum.area * Number.EPSILON * 512 * 11,
        ),
      "slit area",
    );
    assert.ok(slit.record.dpCalls <= 4 * (branch.length + 1) * (upper.length + 1));

    const lower: O.V[] = O.polygon(3, 0);
    const top: O.V[] = O.polygon(3, 1);
    const collapsed: O.V[] = [lower[0]!, [...lower[0]!], ...lower.slice(1)];
    const partial = strip(collapsed, top);
    assert(
      partial.tiles.length > 0 &&
        partial.tiles.length < collapsed.length + top.length &&
        partial.tiles.every(
          (t: O.Triangle): boolean => Math.hypot(...O.normal(t)) > 0,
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
    ] satisfies O.V[][])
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
    const points: O.V[] = [...lower, ...top];
    assert(
      O.admits(
        lower,
        top,
        strip(lower, top, (p: O.V): string => `sheet:${points.indexOf(p)}`).tiles,
      ),
      "unique identities",
    );
  });

  test("caches point identities once per vertex instead of re-querying per tile and edge (NM2)", (): void => {
    const a: O.V[] = O.polygon(12, 0, 1);
    const b: O.V[] = O.polygon(12, 1, 1, 0.05);
    const all: O.V[] = [...a, ...b];
    let identityCalls: number = 0;
    let emitted: number = 0;
    tessellateContourStrip64(
      a,
      b,
      (): void => {
        emitted += 1;
      },
      (p: O.V): string => {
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
