import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieTessellateContourPath64 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { tessellateContourPath64 } from "./tessellateContourPath64";

describe("tessellateContourPath64", () => {
  test("joins rings of different counts in each order of steps, from any pair of first points", (): void => {
    const lower: contourStripOracle.V[] = contourStripOracle.polygon(4, 0, 1000, 0.02);
    const upper: contourStripOracle.V[] = contourStripOracle.polygon(3, 700, 600, 0, 200);
    const points: contourStripOracle.V[] = [...lower, ...upper];
    for (const steps of ["PQPQPQP", "PPQPQPQ"])
      for (const [startP, startQ] of [[0, 0], [1, 2], [3, 1]] as const) {
        const { mesh, pairs } = tessellateContourPath64({
          topologyDomain: "unequal",
          polygons: [
            { id: "lower", stationMm: 0, pointsMm: lower },
            { id: "upper", stationMm: 700, pointsMm: upper },
          ],
          pairs: [{ id: "strip", pId: "lower", qId: "upper", startP, startQ, steps, objectiveAreaMm2: 0 }],
        });
        // The oracle walks the lower ring forwards, so it reads each face the other way round.
        const indices: ArrayLike<number> = mesh.indices!;
        const faces: contourStripOracle.Triangle[] = Array.from({ length: indices.length / 3 }, (_: unknown, face: number): contourStripOracle.Triangle =>
          [2, 1, 0].map((k: number): contourStripOracle.V => points[indices[3 * face + k]!]!) as contourStripOracle.Triangle);
        const [report] = pairs;
        assert.deepEqual([faces.length, report!.triangles, report!.omittedTriangles], [7, 7, 0]);
        assert.ok(contourStripOracle.admits(lower, upper, faces), `${steps} from ${startP}, ${startQ}`);
        assert.ok(Math.abs(report!.areaMm2 / contourStripOracle.area(faces) - 1) < 1e-12, `${report!.areaMm2}`);
      }
  });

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
        pointsOutward(output),
      "independent side area, objective difference and outward normals",
    );
    /** Whether each of the six corners has a unit normal, level and away from the middle of the section. */
    function pointsOutward({ mesh }: IAutoMovieTessellateContourPath64.IResult): boolean {
      const normals: ArrayLike<number> = mesh.normals!;
      return (
        normals.length === 18 &&
        [0, 1, 2, 3, 4, 5].every((corner: number): boolean => {
          const [x, y, z] = [0, 1, 2].map((axis: number): number => normals[3 * corner + axis]!);
          // The corners stand at (0, 0), (w, 0) and (0, w), the middle at (w / 3, w / 3).
          const [ax, az] = ([[-1, -1], [2, -1], [-1, 2]] as const)[corner % 3]!;
          return Math.abs(AutoMovieGeometryMath.hypot(x!, y!, z!) - 1) < 1e-14 && Math.abs(y!) < 1e-14 && ax * x! + az * z! > 0;
        })
      );
    }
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
          pointsOutward(strip),
        "strip area and outward normals",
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
      const [w, h]: [number, number] = [width / 1000, height / 1000];
      const corners: number[] = [0, 0, 0, w, 0, 0, 0, 0, w, 0, h, 0, w, h, 0, 0, h, w];
      assert(
        pairReport.triangles === 0 &&
          pairReport.omittedTriangles === 6 &&
          pairReport.areaMm2 === 0 &&
          pairReport.objectiveDiscrepancyMm2 === 3e6 &&
          pairReport.diagnostics.includes(
            "Unrepresentable or collapsed generated triangles omitted",
          ) &&
          omitted.mesh.positions.length === 18 &&
          corners.every((value: number, i: number): boolean =>
            Math.abs(omitted.mesh.positions[i]! - value) <= 1e-15 * value,
          ) &&
          omitted.mesh.normals?.length === 18 &&
          omitted.mesh.normals.every((value: number): boolean => value === 0),
        "unrepresentable face omissions",
      );
    }
  });
});
