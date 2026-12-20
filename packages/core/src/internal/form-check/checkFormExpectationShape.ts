import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieMesh,
  IAutoMovieMeshPiece,
  IAutoMovieMeshWinding,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMeshInspectionOperations as SharedMeshInspection } from "@automovie/geometry";
const createMeshWindingQuery = SharedMeshInspection.createMeshWindingQuery;
import { CHECK_FORM_EXPECTATION_AXES } from "./CHECK_FORM_EXPECTATION_AXES";
import { ascending } from "./ascending";

const measureMeshPieces = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces;

/*
 * The findings of every given shape field on one subject's mesh, in field
 * order.
 */
export function checkFormExpectationShape(
  subject: IAutoMovieFormCheck.Subject,
  mesh: IAutoMovieMesh,
  expectation: IAutoMovieFormExpectation,
): IAutoMovieFormCheck.IFinding[] {
  const findings: IAutoMovieFormCheck.IFinding[] = [];
  if (expectation.size !== undefined) {
    const extents: number[] = [0, 1, 2].map((axis: number): number => {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let at: number = axis; at < mesh.positions.length; at += 3) {
        low = Math.min(low, mesh.positions[at]!);
        high = Math.max(high, mesh.positions[at]!);
      }
      return high - low;
    });
    CHECK_FORM_EXPECTATION_AXES.forEach((
      axis: "x" | "y" | "z",
      at: number,
    ): void => {
      const expected: IAutoMovieFormExpectation.IRange | undefined =
        expectation.size![axis];
      const measured: number = extents[at]!;
      if (
        expected !== undefined &&
        (measured < expected.min || measured > expected.max)
      )
        findings.push({ field: "size", subject, axis, measured, expected });
    });
  }

  if (expectation.pieces !== undefined || expectation.genera !== undefined) {
    const pieces: IAutoMovieMeshPiece[] = measureMeshPieces(mesh);
    if (
      expectation.pieces !== undefined &&
      pieces.length !== expectation.pieces
    )
      findings.push({
        field: "pieces",
        subject,
        measured: pieces.length,
        expected: expectation.pieces,
      });
    if (expectation.genera !== undefined) {
      const measured: (number | null)[] = pieces
        .map((piece: IAutoMovieMeshPiece): number | null => piece.genus)
        .sort(ascending);
      const expected: number[] = [...expectation.genera].sort(ascending);
      if (
        measured.length !== expected.length ||
        measured.some(
          (genus: number | null, at: number): boolean => genus !== expected[at],
        )
      )
        findings.push({
          field: "genera",
          subject,
          measured,
          expected: expectation.genera,
        });
    }
  }

  if (expectation.solid !== undefined || expectation.empty !== undefined) {
    const winding: (point: readonly number[]) => IAutoMovieMeshWinding =
      createMeshWindingQuery(mesh);
    for (const field of ["solid", "empty"] as const)
      (expectation[field] ?? []).forEach(
        (point: IAutoMovieVector3, index: number): void => {
          const measured: IAutoMovieMeshWinding = winding([
            point.x,
            point.y,
            point.z,
          ]);
          const held: boolean =
            field === "solid"
              ? measured.inside
              : !measured.inside && !measured.surface;
          if (!held)
            findings.push({
              field,
              subject,
              index,
              point: { ...point },
              measured,
            });
        },
      );
  }
  return findings;
}
