import {
  type AutoMovieBernsteinGrid64,
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieVector3Tuple,
  type IAutoMovieBicubicAtlas64,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMoviePrepareBicubicAtlasBoundary64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieBicubicAtlasPlan64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasPlan64";
import { boundBicubicSecondDerivatives64 } from "../boundBicubicSecondDerivatives64";
import { phase } from "../engineCanonicalBoundary64/phase";
import { clone } from "../engineCurveMath64/clone";
import { prepareBicubicAtlasBoundary64 } from "./prepareBicubicAtlasBoundary64";
import { prepareBicubicRounding64 } from "./prepareBicubicRounding64";
import { splitBicubicGridHalf64 } from "./splitBicubicGridHalf64";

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
): IAutoMovieBicubicAtlasPlan64.IResult {
  const vertexOffset: number = input.vertexOffset ?? 0;
  if (
    !input.topologyDomain.trim() ||
    input.toleranceMm <= 0 ||
    !Number.isSafeInteger(input.maxCells) ||
    input.maxCells < 1 ||
    !Number.isSafeInteger(input.maxVerticesPerChunk) ||
    input.maxVerticesPerChunk < 3 ||
    !Number.isSafeInteger(vertexOffset) ||
    vertexOffset < 0
  )
    throw new Error(
      "A physical domain, positive tolerance and atlas budgets are required",
    );
  const names: Set<string> = new Set();
  const controlCount: number = input.controlsMm.length;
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
      if (id < 0 || id >= controlCount)
        throw new Error("A patch control ID must index the declared registry");
    }
  }
  const nets: Map<string, AutoMovieBernsteinPolynomial64> = new Map();
  const boundary: IAutoMoviePrepareBicubicAtlasBoundary64.IResult =
    prepareBicubicAtlasBoundary64(input, SIDES, nets);
  const {
    curves,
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
    (
      patch: IAutoMovieBicubicAtlas64.IPatch,
      p: number,
    ): IAutoMovieBicubicAtlas64.IPlan => {
      let hasConflict: boolean = false;
      const grid: AutoMovieBernsteinGrid64 = new Array(4);
      for (let r: number = 0; r < 4; ++r) {
        const row: AutoMovieBernsteinPolynomial64 = new Array(4);
        for (let c: number = 0; c < 4; ++c) {
          const id: number = patch.controlIds[r * 4 + c]!;
          const key: string = root(`control:${id}`);
          if (conflicts.has(key)) hasConflict = true;
          const constructed: AutoMovieVector3Tuple | undefined =
            canonicalPositions.get(key);
          row[c] =
            constructed === undefined
              ? clone(input.controlsMm[id]!)
              : clone(constructed);
        }
        grid[r] = row;
      }
      if (hasConflict)
        return {
          grid,
          cells: [],
          diagnostics: [
            "canonical-coefficient-conflict: declared endpoint or handle authorities disagree or overflowed",
          ],
        };
      for (let side: number = 0; side < 4; side++) {
        const key: string = `${patch.id}:${side}`;
        const binding: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding =
          bindings.get(key)!;
        let net: AutoMovieBernsteinPolynomial64 | undefined = nets.get(key);
        if (net === undefined) {
          net = AutoMovieGeometryBernsteinSubdivision64.restrict(
            curves.get(binding.authority)!,
            Math.min(binding.start, binding.end),
            Math.max(binding.start, binding.end),
          );
          if (binding.start > binding.end) net.reverse();
        }
        const points: AutoMovieBernsteinPolynomial64 = [
          canonicalPoint(
            binding.authority,
            phase(binding.start, binding.end, 0),
          ),
          net[1]!,
          net[2]!,
          canonicalPoint(
            binding.authority,
            phase(binding.start, binding.end, 1),
          ),
        ];
        const sideSlots = SIDES[side]!;
        for (let k: number = 0; k < 4; k++) {
          const slot: number = sideSlots[k]!;
          grid[slot >> 2]![slot & 3] = points[k]!;
        }
      }
      const cells: IAutoMovieBicubicAtlas64.ICell[] = [],
        diagnostics: string[] = [];
      if (p >= input.maxCells)
        return {
          grid,
          cells,
          diagnostics: ["resource-unprocessed: no atlas root cell slot"],
        };
      const stack: IAutoMovieBicubicAtlas64.ICell[] = [
        { u0: 0, u1: 1, v0: 0, v1: 1, grid, error: 0 },
      ];
      // Halvings behind each pending cell, in the order of the stack.
      const halvings: number[] = [0];
      const rounding: (halvings: number) => number = prepareBicubicRounding64([
        grid,
      ]);
      while (stack.length) {
        const cell: IAutoMovieBicubicAtlas64.ICell = stack.pop()!;
        const halved: number = halvings.pop()!;
        try {
          const b: [number, number, number] = boundBicubicSecondDerivatives64(
            cell.grid,
          );
          const curvature: number = b[0] + b[1] + b[2];
          cell.error =
            curvature === 0 && halved === 0 ? 0 : curvature + rounding(halved);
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
          const [a, z]: [AutoMovieBernsteinGrid64, AutoMovieBernsteinGrid64] =
            splitBicubicGridHalf64(cell.grid, alongU);
          allocated++;
          halvings.push(halved + 1, halved + 1);
          if (alongU) {
            stack.push(
              { u0: middle, u1: cell.u1, v0: cell.v0, v1: cell.v1, grid: z, error: 0 },
              { u0: cell.u0, u1: middle, v0: cell.v0, v1: cell.v1, grid: a, error: 0 },
            );
          } else {
            stack.push(
              { u0: cell.u0, u1: cell.u1, v0: middle, v1: cell.v1, grid: z, error: 0 },
              { u0: cell.u0, u1: cell.u1, v0: cell.v0, v1: middle, grid: a, error: 0 },
            );
          }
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
    norm: AutoMovieGeometrySolidVector.norm,
    cross: AutoMovieGeometrySolidVector.cross,
    plans,
  };
}
