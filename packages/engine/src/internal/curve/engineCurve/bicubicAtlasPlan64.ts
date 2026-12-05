import { type AutoMovieBernsteinGrid64, type AutoMovieBernsteinPolynomial64, type AutoMovieVector3Tuple, type IAutoMovieBicubicAtlas64, type IAutoMovieBicubicAtlasPlan64, type IAutoMovieBicubicAtlasTessellation64, type IAutoMoviePrepareBicubicAtlasBoundary64 } from "@automovie/interface";
import { AutoMovieEngineBernsteinSubdivision64 } from "../../../geometry/AutoMovieEngineBernsteinSubdivision64";
import { AutoMovieEngineCanonicalBoundary64 } from "../../../geometry/AutoMovieEngineCanonicalBoundary64";
import { AutoMovieEngineCurveMath64 } from "../../../geometry/AutoMovieEngineCurveMath64";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { boundBicubicSecondDerivatives64 } from "../boundBicubicSecondDerivatives64";

import { prepareBicubicAtlasBoundary64 } from "./prepareBicubicAtlasBoundary64";

/**
 * Plan bicubic atlas leaves under a shared cell budget.
 *
 * Unrepresentable estimates leave local diagnostics. Unresolved cells are
 * omitted unless the coarse policy keeps finite leaves. Cell and chunk minima
 * are one and three; the first vertex index defaults to zero.
 */
export function bicubicAtlasPlan64(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
  SIDES: readonly (readonly number[])[],
  CORNERS: readonly (readonly [number, number, number])[],
): IAutoMovieBicubicAtlasPlan64.IResult {
  const vertexOffset: number = input.vertexOffset ?? 0;
  if (
    !input.topologyDomain.trim() ||
    input.toleranceMm <= 0 ||
    input.maxCells < 1 ||
    input.maxVerticesPerChunk < 3 ||
    vertexOffset < 0
  )
    throw new Error(
      "A physical domain, positive tolerance and atlas budgets are required",
    );
  const names: Set<string> = new Set();
  for (const patch of input.patches) {
    if (
      !patch.id.trim() ||
      names.has(patch.id) ||
      patch.controlIds.length !== 16
    )
      throw new Error(
        "Unique named bicubic patches with sixteen control IDs required",
      );
    names.add(patch.id);
    for (let i: number = 0; i < 16; i++) {
      const id: number = patch.controlIds[i]!;
      if (id < 0 || id >= input.controlsMm.length)
        throw new Error("A patch control ID must index the declared registry");
    }
  }
  const boundary: IAutoMoviePrepareBicubicAtlasBoundary64.IResult =
    prepareBicubicAtlasBoundary64(input, SIDES);
  const {
    authorities,
    bindings,
    root,
    canonicalPoint,
    positions: canonicalPositions,
    conflicts,
  }: typeof boundary = boundary;
  const fanVertices: Map<
    string,
    Map<string, IAutoMovieBicubicAtlas64.IVertex>
  > = new Map();
  let allocated: number = Math.min(input.maxCells, input.patches.length);
  const plans: IAutoMovieBicubicAtlas64.IPlan[] = input.patches.map(
    (patch: IAutoMovieBicubicAtlas64.IPatch, p: number): IAutoMovieBicubicAtlas64.IPlan => {
      const grid: AutoMovieBernsteinGrid64 = Array.from(
        { length: 4 },
        (_: unknown, r: number): AutoMovieBernsteinPolynomial64 =>
          Array.from(
            { length: 4 },
            (_unused: unknown, c: number): AutoMovieVector3Tuple => {
              const id: number = patch.controlIds[r * 4 + c]!,
                constructed: AutoMovieVector3Tuple | undefined =
                  canonicalPositions.get(root(`control:${id}`));
              return constructed === undefined
                ? AutoMovieEngineCurveMath64.clone(input.controlsMm[id]!)
                : AutoMovieEngineCurveMath64.clone(constructed);
            },
          ),
      );
      if (
        patch.controlIds.some((id: number): boolean =>
          conflicts.has(root(`control:${id}`)),
        )
      )
        return {
          grid,
          cells: [],
          diagnostics: [
            "canonical-coefficient-conflict: declared endpoint or handle authorities disagree or overflowed",
          ],
        };
      for (let side: number = 0; side < 4; side++) {
        const binding: IAutoMovieBicubicAtlas64.Binding | undefined = bindings.get(
          `${patch.id}:${side}`,
        );
        if (!binding) continue;
        const net: AutoMovieBernsteinPolynomial64 = AutoMovieEngineBernsteinSubdivision64.restrict(
          authorities
            .get(binding.authority)!
            .map(
              (id: number): AutoMovieVector3Tuple =>
                AutoMovieEngineCurveMath64.clone(input.controlsMm[id]!),
            ),
          Math.min(binding.start, binding.end),
          Math.max(binding.start, binding.end),
        );
        if (binding.start > binding.end) net.reverse();
        net[0] = canonicalPoint(
          binding.authority,
          AutoMovieEngineCanonicalBoundary64.phase(binding.start, binding.end, 0),
        );
        net[3] = canonicalPoint(
          binding.authority,
          AutoMovieEngineCanonicalBoundary64.phase(binding.start, binding.end, 1),
        );
        for (let k: number = 0; k < 4; k++) {
          const slot: number = SIDES[side]![k]!;
          grid[Math.floor(slot / 4)]![slot % 4] = net[k]!;
        }
      }
      for (const [slot, u, v] of CORNERS) {
        const point: AutoMovieVector3Tuple | undefined = canonicalPositions.get(
          root(`control:${patch.controlIds[slot]}`),
        );
        if (point) grid[v * 3]![u * 3] = point;
      }
      const cells: IAutoMovieBicubicAtlas64.ICell[] = [],
        diagnostics: string[] = [];
      if (p >= input.maxCells)
        return {
          grid,
          cells,
          diagnostics: ["resource-unprocessed: no atlas root cell slot"],
        };
      const stack: IAutoMovieBicubicAtlas64.ICell[] = [{ u0: 0, u1: 1, v0: 0, v1: 1, grid, error: 0 }];
      while (stack.length) {
        const cell: IAutoMovieBicubicAtlas64.ICell = stack.pop()!;
        try {
          const b: [number, number, number] = boundBicubicSecondDerivatives64(
            cell.grid,
          );
          cell.error = b[0] + b[1] + b[2];
          if (cell.error <= input.toleranceMm) {
            cells.push(cell);
            continue;
          }
          if (allocated >= input.maxCells) {
            if (input.cellBudgetPolicy === "retain-coarse") {
              cells.push(cell);
              diagnostics.push(
                `approximation-unqualified: retained cell [${cell.u0},${cell.u1}]x[${cell.v0},${cell.v1}], error estimate ${cell.error} mm exceeds ${input.toleranceMm} mm`,
              );
            } else
              diagnostics.push(
                `resource-unprocessed: cell [${cell.u0},${cell.u1}]x[${cell.v0},${cell.v1}]`,
              );
            continue;
          }
          const alongU: boolean = b[0] >= b[2],
            middle: number = alongU
              ? (cell.u0 + cell.u1) / 2
              : (cell.v0 + cell.v1) / 2;
          if (
            alongU
              ? middle <= cell.u0 || middle >= cell.u1
              : middle <= cell.v0 || middle >= cell.v1
          )
            throw new Error("unrepresentable subdivision chart");
          const a: AutoMovieBernsteinGrid64 = [],
            z: AutoMovieBernsteinGrid64 = [];
          if (alongU)
            for (const row of cell.grid) {
              const parts: [
                AutoMovieBernsteinPolynomial64,
                AutoMovieBernsteinPolynomial64,
              ] = AutoMovieEngineBernsteinSubdivision64.split(row, 0.5);
              a.push(parts[0]);
              z.push(parts[1]);
            }
          else {
            const columns: [
              AutoMovieBernsteinPolynomial64,
              AutoMovieBernsteinPolynomial64,
            ][] = [0, 1, 2, 3].map(
              (
                c: number,
              ): [
                AutoMovieBernsteinPolynomial64,
                AutoMovieBernsteinPolynomial64,
              ] =>
                AutoMovieEngineBernsteinSubdivision64.split(
                  cell.grid.map(
                    (
                      row: AutoMovieBernsteinPolynomial64,
                    ): AutoMovieVector3Tuple => row[c]!,
                  ),
                  0.5,
                ),
            );
            for (let r: number = 0; r < 4; r++) {
              a.push(
                columns.map(
                  (
                    x: [
                      AutoMovieBernsteinPolynomial64,
                      AutoMovieBernsteinPolynomial64,
                    ],
                  ): AutoMovieVector3Tuple => x[0][r]!,
                ),
              );
              z.push(
                columns.map(
                  (
                    x: [
                      AutoMovieBernsteinPolynomial64,
                      AutoMovieBernsteinPolynomial64,
                    ],
                  ): AutoMovieVector3Tuple => x[1][r]!,
                ),
              );
            }
          }
          allocated++;
          stack.push(
            { ...cell, grid: z, ...(alongU ? { u0: middle } : { v0: middle }) },
            { ...cell, grid: a, ...(alongU ? { u1: middle } : { v1: middle }) },
          );
        } catch (error) {
          diagnostics.push(
            `arithmetic-unprocessed: cell [${cell.u0},${cell.u1}]x[${cell.v0},${cell.v1}]: ${error instanceof Error ? error.message : "unresolved"}`,
          );
        }
      }
      return { grid, cells, diagnostics };
    },
  );

  return {
    boundary,
    fanVertices,
    norm: AutoMovieEngineSolidVector.norm,
    cross: AutoMovieEngineSolidVector.cross,
    plans,
  };
}
