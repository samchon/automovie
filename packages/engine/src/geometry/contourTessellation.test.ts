import { AutoMovieEngineCurve } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieTessellateContourPath64,
} from "@automovie/interface";

import {
  contourStripOracle as O,
} from "../../../../tooling/test-runner/src/support/engine/contourStripOracle";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("contour tessellation", () => {
  test("triangulates closed contour paths in authored order and refuses malformed panels", (): void => {
    function contourStrip(
      widthMm: number,
      heightMm: number,
    ): IAutoMovieTessellateContourPath64.IInput {
      return {
        topologyDomain: "triangular-contour",
        polygons: [
          {
            id: "p",
            stationMm: 0,
            pointsMm: [
              [0, 0, 0],
              [widthMm, 0, 0],
              [0, 0, widthMm],
            ],
          },
          {
            id: "q",
            stationMm: heightMm,
            pointsMm: [
              [0, heightMm, 0],
              [widthMm, heightMm, 0],
              [0, heightMm, widthMm],
            ],
          },
        ],
        pairs: [
          {
            id: "strip",
            pId: "p",
            qId: "q",
            startP: 0,
            startQ: 0,
            steps: "PQPQPQ",
            objectiveAreaMm2: 3e6,
          },
        ],
      };
    }

    const tessellate = AutoMovieEngineCurve.tessellateContourPath64;
    const ordinary = contourStrip(1000, 1000);
    const output = tessellate(ordinary);
    const area: number = (2 + Math.SQRT2) * 1e6;
    assert.deepStrictEqual(
      [output.mesh.positions, output.mesh.indices],
      [
        [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1],
        [0, 3, 1, 4, 1, 3, 1, 4, 2, 5, 2, 4, 2, 5, 0, 3, 0, 5],
      ],
      "metre positions and saved face order",
    );
    assert.deepStrictEqual(
      [output.mesh.physicalVertices?.vertices, output.construction[0]],
      [
        [0, 1, 2, 3, 4, 5],
        {
          id: "p",
          points: [
            [0, 0, 0],
            [1, 0, 0],
            [0, 0, 1],
            [0, 0, 0],
          ],
        },
      ],
      "physical identity and closed lower ring",
    );
    const report = output.pairs[0]!;
    assert(
      report.firstTriangle === 0 &&
        report.triangles === 6 &&
        report.omittedTriangles === 0 &&
        Math.abs(report.areaMm2 - area) < 1e-8 &&
        Math.abs(report.objectiveDiscrepancyMm2 - (area - 3e6)) < 1e-8 &&
        output.mesh.normals?.length === 18 &&
        output.mesh.normals.every(Number.isFinite),
      "independent side area and objective difference",
    );
    const pair = ordinary.pairs[0]!;
    const rotated = tessellate({
      ...ordinary,
      pairs: [{ ...pair, startP: 1, startQ: 1 }],
    });
    assert.deepStrictEqual(
      rotated.mesh.indices,
      [1, 4, 2, 5, 2, 4, 2, 5, 0, 3, 0, 5, 0, 3, 1, 4, 1, 3],
      "rotation of both leading ordinals",
    );
    const repeated = tessellate({
      ...ordinary,
      pairs: [pair, { ...pair, id: "repeat" }],
    });
    assert(
      repeated.pairs[1]?.firstTriangle === 6 &&
        repeated.pairs[1].triangles === 6 &&
        repeated.pairs[1].diagnostics.includes("Repeated generated face") &&
        tessellate({ ...ordinary, pairs: [] }).mesh.positions.length === 18,
      "qualified faces survive repetition and empty walks preserve saved positions",
    );

    const upper = ordinary.polygons[1]!;
    function wrongPoints(
      point: AutoMovieVector3Tuple,
    ): IAutoMovieTessellateContourPath64.IInput {
      return {
        ...ordinary,
        polygons: [
          ordinary.polygons[0]!,
          { ...upper, pointsMm: [upper.pointsMm[0]!, point, upper.pointsMm[2]!] },
        ],
      };
    }
    const invalid: [string, IAutoMovieTessellateContourPath64.IInput, string][] =
      [
        [
          "start P past its ring",
          { ...ordinary, pairs: [{ ...pair, startP: 3 }] },
          "A complete path",
        ],
        [
          "negative start Q",
          { ...ordinary, pairs: [{ ...pair, startQ: -1 }] },
          "A complete path",
        ],
        [
          "negative objective",
          { ...ordinary, pairs: [{ ...pair, objectiveAreaMm2: -1 }] },
          "A complete path",
        ],
        [
          "point off its station plane",
          wrongPoints([0, 999, 0]),
          "Y-plane polygons",
        ],
        [
          "whole pair area overflow",
          contourStrip(1e154, 8e153),
          'Contour pair "strip" area must remain finite',
        ],
      ];
    assert.deepStrictEqual(
      invalid
        .filter(
          ([, input, message]) => !throwsError(() => tessellate(input), message),
        )
        .map(([name]) => name),
      [],
      "domain and aggregate refusals",
    );

    // A positive projected area too small to round to a nonzero binary64 still
    // gives representable side areas when the station separation is one metre.
    for (const [width, height, areaScale] of [
      [1e-170, 1000, 1e-167],
      [1e150, 1e150, 1e300],
    ] as const) {
      const strip = tessellate(contourStrip(width, height));
      assert(
        strip.pairs[0]?.triangles === 6 &&
          Math.abs(strip.pairs[0].areaMm2 / areaScale - (2 + Math.SQRT2)) <
            1e-14 &&
          strip.mesh.normals?.every(Number.isFinite) === true,
        "finite strip area",
      );
    }

    // The first collapses in the published metre coordinates. The other strips
    // overflow either the cross magnitude or the conversion to square mm.
    for (const [width, height] of [
      [1000, Number.MIN_VALUE],
      [1e200, 1e200],
      [1e150, 1e159],
    ] as const) {
      const omitted = tessellate(contourStrip(width, height));
      const pairReport = omitted.pairs[0]!;
      assert(
        pairReport.triangles === 0 &&
          pairReport.omittedTriangles === 6 &&
          pairReport.areaMm2 === 0 &&
          pairReport.objectiveDiscrepancyMm2 === 3e6 &&
          pairReport.diagnostics.includes(
            "Unrepresentable or collapsed generated triangles omitted",
          ) &&
          omitted.mesh.positions.every(Number.isFinite) &&
          omitted.mesh.normals?.length === 18 &&
          omitted.mesh.normals.every((value: number): boolean => value === 0),
        "unrepresentable face omissions",
      );
    }
  });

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
      AutoMovieEngineCurve.tessellateContourStrip64(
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
            record !== undefined && record.qualified && record.elapsedMs === null,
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
      "slit qualified",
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
          AutoMovieEngineCurve.tessellateContourStrip64(boundary, top, emit),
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
            AutoMovieEngineCurve.tessellateContourStrip64(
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
});
