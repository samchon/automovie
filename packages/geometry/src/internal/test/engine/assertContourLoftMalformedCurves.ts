import { AutoMovieGeometryCurve } from "../../../geometry/curve/AutoMovieGeometryCurve";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import type {
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

import { contourLoftBoundaryOracle } from "../contourLoftBoundaryOracle";

const { intervalTriangles, aligned }: typeof contourLoftBoundaryOracle = contourLoftBoundaryOracle;

/**
 * Loft a section with a curve that has no span, and with one whose phase intervals do not match its
 * spans: its neighbours stay, and the interval names the curve.
 */
export function assertContourLoftMalformedCurves(
  admissionSections: IAutoMovieContourLoft64.ISection[],
  complete: IAutoMovieContourLoft64.IInterval[],
): void {
  const originalCurve: IAutoMovieCubicBezierCurve64 =
    admissionSections[0].loops[1].curve;

  const invalidCurves: {
    name: string;
    curve: IAutoMovieCubicBezierCurve64;
    diagnosticPoints: number;
  }[] = [
    {
      name: "empty coefficients",
      curve: { ...originalCurve, spans: [], phaseIntervals: [] },
      diagnosticPoints: 0,
    },
    {
      name: "spans without phase intervals",
      curve: { ...originalCurve, phaseIntervals: [] },
      diagnosticPoints: 1,
    },
  ];

  const invalidCurveId: string = `${originalCurve.name}.section.0.loop.1`;

  for (const scenario of invalidCurves) {
    const changed: IAutoMovieContourLoft64.ISection[] = [
      {
        ...admissionSections[0],
        loops: [
          admissionSections[0].loops[0],
          { curve: scenario.curve, winding: 1 },
        ],
      },
      ...admissionSections.slice(1),
    ];
    const realized = AutoMovieGeometryCurve.realizeContourLoft64({
        sections: changed,
        intervals: complete,
        events: [],
        chordToleranceMm: 0.25,
      });
    assert.ok(!realized.success && realized.value !== null);
    assert.ok(realized.errors.some(({ reason }) => reason.toLowerCase().includes("curve")));
    const retained: IAutoMovieContourLoft64.IResult = realized.value;
    assert.deepEqual(intervalTriangles(retained), [8, 16], `${scenario.name} keeps independent strip geometry`);
    assert.ok(retained.unresolved.some(
        (
          record: IAutoMovieContourLoft64.IResult["unresolved"][number],
        ): boolean =>
          nclose(record.beforeMm, 0, 0) &&
          nclose(record.afterMm, 2, 0) &&
          record.reason?.toLowerCase().includes("curve") === true,
      ), `${scenario.name} has an explicit local source diagnostic`);
    const diagnostic:
      | IAutoMovieContourLoft64.IResult["construction"][number]
      | undefined = retained.construction.find(
      (
        record: IAutoMovieContourLoft64.IResult["construction"][number],
      ): boolean => record.id === invalidCurveId,
    );
    assert.ok(diagnostic !== undefined &&
        diagnostic.points.length === scenario.diagnosticPoints &&
        (scenario.diagnosticPoints === 0 ||
          diagnostic.points[0].every((value: number, k: number): boolean =>
            nclose(value, originalCurve.spans[0][0][k] * 0.001, 0),
          )), `${scenario.name} retains only an actual interpretable diagnostic endpoint`);
    assert.ok(aligned(
        {
          ...retained,
          construction: retained.construction.filter(
            (
              record: IAutoMovieContourLoft64.IResult["construction"][number],
            ): boolean => record.id !== invalidCurveId,
          ),
        },
        admissionSections,
      ), `${scenario.name} leaves valid neighbors on their original source curves`);
  }
}
