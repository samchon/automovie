import type { AutoMovieVector3Tuple, IAutoMovieTessellateContourPath64 } from "@automovie/interface";

import { throwsError } from "../../../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { tessellateContourPath64 } from "./tessellateContourPath64";

describe("tessellateContourPath64", () => {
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

    const tessellate = tessellateContourPath64;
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
});
