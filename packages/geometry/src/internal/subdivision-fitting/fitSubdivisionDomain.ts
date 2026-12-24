import type {
  IAutoMovieFitSubdivisionDomain,
  IAutoMovieQuadraticRow,
  IAutoMovieSubdivisionLevel,
} from "@automovie/interface";

import type { IAutoMovieSolveQuadraticProgram } from "../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { powBinary64 } from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { prepareEqualityQuadraticProgram } from "../quadratic-program/quadraticProgram";
import { limitSubdivisionTopologyRows } from "../subdivision-limit/limitSubdivisionTopologyRows";
import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { refineSubdivisionLevel } from "../subdivision-refinement/refineSubdivisionLevel";
import type { IFitSubdivisionDomainEquality } from "./IFitSubdivisionDomainEquality";
import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";
import { CONTRADICTION_WEIGHT } from "./CONTRADICTION_WEIGHT";
import { identitySubdivisionStencils } from "./identitySubdivisionStencils";
import { readSubdivisionStencil } from "./readSubdivisionStencil";
import { refineSubdivisionStencils } from "./refineSubdivisionStencils";
import { subdivisionBendingRows } from "./subdivisionBendingRows";

/**
 * Fit a manifold quad crop to authored limit points after the asked number of
 * refinements.
 *
 * Supply finite cage-local controlling positions and optional finite limit
 * targets in metres, dense anchor flags and safe integer source-face
 * ordinals. Anchor rows constrain the source controls. A limit target
 * constrains the corresponding refined limit point. Coarse controls and fine
 * detail compose on the same refinement identities.
 *
 * The support collar and the refined surface outside the region stay fixed.
 * A limit target on a crease takes the limit mask of that crease. Output
 * contains the generating level, solved coarse controls and largest local
 * equality residual. Constraints that contradict each other are met as closely
 * as least squares allow. The caller checks the resulting shape and poses.
 *
 * @throws Error for invalid geometry or constraints, or unrepresentable fitted
 *   values.
 */
export function fitSubdivisionDomain(
  props: IAutoMovieFitSubdivisionDomain.IProps,
): IAutoMovieFitSubdivisionDomain.IResult {
  if (props.refinements < 1)
    throw new Error("a fitting domain needs at least one refinement");
  let level: IAutoMovieSubdivisionLevel = admitSubdivisionCage(props.cage);
  const old: number = level.topology.vertexCount;
  if (props.controlPositions.length !== 3 * old)
    throw new Error("fitting control positions must be source vertex triples");
  if (props.anchors.length !== old || props.limitTargets.length !== old)
    throw new Error("fitting constraints must match the source vertex count");
  for (const face of props.regionFaces)
    if (face < 0 || face >= props.cage.faces.length)
      throw new Error("fitting region face is out of range");
  const coarseLimits: ISubdivisionStencilRows = limitSubdivisionTopologyRows(
    level.topology,
    identitySubdivisionStencils(old),
  );
  let rowsOverCage: ISubdivisionStencilRows = identitySubdivisionStencils(old);
  for (let step: number = 0; step < props.refinements; step++) {
    rowsOverCage = refineSubdivisionStencils(level.topology, rowsOverCage);
    level = refineSubdivisionLevel(level);
  }
  const refinement: Array<Map<number, number>> = Array.from(
    { length: rowsOverCage.rowCount },
    (_: unknown, i: number): Map<number, number> =>
      readSubdivisionStencil(rowsOverCage, i),
  );
  const count: number = level.topology.vertexCount;
  const fineFaces: number[][] = Array.from(
    { length: level.topology.faceOffsets.length - 1 },
    (_: unknown, f: number): number[] =>
      level.topology.faceVertices.slice(
        level.topology.faceOffsets[f],
        level.topology.faceOffsets[f + 1],
      ),
  );
  const fineLimits: ISubdivisionStencilRows = limitSubdivisionTopologyRows(
    level.topology,
    identitySubdivisionStencils(count),
  );
  const equalities: Array<IFitSubdivisionDomainEquality> = [];
  for (let i: number = 0; i < old; i++) {
    const target: readonly [number, number, number] | null =
      props.limitTargets[i]!;
    if (target !== null) {
      const terms: Map<number, number> = readSubdivisionStencil(
        coarseLimits,
        i,
      );
      for (const [j, weight] of readSubdivisionStencil(fineLimits, i))
        if (j >= old) terms.set(j, (terms.get(j) ?? 0) + weight);
      equalities.push({ terms, target });
    }
    if (props.anchors[i])
      equalities.push({
        terms: new Map([[i, 1]]),
        target: props.controlPositions.slice(3 * i, 3 * i + 3),
      });
  }
  const outside: Set<number> = new Set();
  // Every refinement divides each quad into four, listed together.
  const finePerCoarse: number = powBinary64(4, props.refinements);
  fineFaces.forEach((face: number[], f: number): void => {
    if (!props.regionFaces.has(Math.floor(f / finePerCoarse)))
      for (const vertex of face) outside.add(vertex);
  });
  refinement.forEach((row: Map<number, number>, i: number): void => {
    const pureAnchor: boolean = [...row.keys()].every(
      (j: number): boolean => props.anchors[j]!,
    );
    if (i >= old && pureAnchor)
      equalities.push({ terms: new Map([[i, 1]]), target: [0, 0, 0] });
    else if (outside.has(i) && (i >= old || !pureAnchor)) {
      const terms: Map<number, number> = new Map(row);
      if (i >= old) terms.set(i, 1);
      const controls: [number, number][] = [...row];
      equalities.push({
        terms,
        target: [0, 1, 2].map((axis: number): number =>
          controls.reduce(
            (sum: number, [j, weight]: [number, number]): number =>
              sum + weight * props.controlPositions[3 * j + axis]!,
            0,
          ),
        ),
      });
    }
  });
  const energy: Array<Map<number, number>> = subdivisionBendingRows(level).map(
    (row: Map<number, number>): Map<number, number> => {
      const terms: Map<number, number> = new Map();
      for (const [i, weight] of row) {
        for (const [j, coefficient] of refinement[i]!)
          terms.set(j, (terms.get(j) ?? 0) + weight * coefficient);
        if (i >= old) terms.set(i, (terms.get(i) ?? 0) + weight);
      }
      return terms;
    },
  );
  const rows: IAutoMovieQuadraticRow[] = [
    ...equalities.map(
      (row: {
        terms: Map<number, number>;
        target: readonly number[];
      }): IAutoMovieQuadraticRow => ({
        indices: [...row.terms.keys()],
        weights: [...row.terms.values()],
        lower: 0,
        upper: 0,
      }),
    ),
    ...energy.map(
      (row: Map<number, number>, i: number): IAutoMovieQuadraticRow => ({
        indices: [...row.keys(), count + i],
        weights: [...row.values()].map((x: number): number => -x).concat(1),
        lower: 0,
        upper: 0,
      }),
    ),
  ];
  const diagonal: number[] = [
    ...new Array<number>(count).fill(0),
    ...new Array<number>(count).fill(1),
  ];
  const linear: number[] = new Array<number>(2 * count).fill(0);
  const solve: ReturnType<
    typeof prepareEqualityQuadraticProgram
  > = prepareEqualityQuadraticProgram({
    diagonal,
    linear,
    rows,
  });
  // Where the constraints allow no solution, each one may be missed, and the
  // squares of what they miss outweigh the bending.
  let solveClosest: typeof solve | undefined;
  const bounds: number[] = new Array<number>(rows.length).fill(0);
  const coordinates: number[] = new Array<number>(3 * count).fill(0);
  const iterations: number[] = [];
  let maximumEqualityError: number = 0;
  let converged: boolean = true;
  for (let axis: number = 0; axis < 3; axis++) {
    for (let i: number = 0; i < equalities.length; i++)
      bounds[i] = equalities[i]!.target[axis]!;
    let solved: IAutoMovieSolveQuadraticProgram.IResult = solve(bounds);
    if (solved.status !== 1) {
      converged = false;
      solveClosest ??= prepareEqualityQuadraticProgram({
        diagonal: [
          ...diagonal,
          ...equalities.map((): number => CONTRADICTION_WEIGHT),
        ],
        linear: [...linear, ...equalities.map((): number => 0)],
        rows: rows.map(
          (row: IAutoMovieQuadraticRow, i: number): IAutoMovieQuadraticRow =>
            i < equalities.length
              ? {
                  ...row,
                  indices: [...row.indices, 2 * count + i],
                  weights: [...row.weights, -1],
                }
              : row,
        ),
      });
      solved = solveClosest(bounds);
      for (let i: number = 0; i < equalities.length; i++)
        maximumEqualityError = Math.max(
          maximumEqualityError,
          Math.abs(solved.primal[2 * count + i]!),
        );
    }
    // This and the following infinity tests detect overflow of this code's own
    // solve and limit evaluation, not an invalid input.
    if (!(solved.maximumViolation < Infinity))
      throw new Error("Subdivision fitting residual must be finite");
    maximumEqualityError = Math.max(
      maximumEqualityError,
      solved.maximumViolation,
    );
    iterations.push(solved.iterations);
    for (let i: number = 0; i < count; i++) {
      const value: number = solved.primal[i]!;
      if (overflowsBinary64(value))
        throw new Error("Subdivision fitted controls must be finite");
      coordinates[3 * i + axis] = value;
    }
  }
  const positions: number[] = new Array<number>(3 * count).fill(0);
  refinement.forEach((row: Map<number, number>, i: number): void => {
    for (let axis: number = 0; axis < 3; axis++) {
      let value: number = i >= old ? coordinates[3 * i + axis]! : 0;
      for (const [j, weight] of row) {
        value += weight * coordinates[3 * j + axis]!;
        // Tested at each step, before an opposite infinity can meet it.
        if (overflowsBinary64(value))
          throw new Error("Subdivision fitted positions must be finite");
      }
      positions[3 * i + axis] = value;
    }
  });
  if (level.uvs?.some(overflowsBinary64))
    throw new Error("Subdivision fitted UVs must be finite");
  return {
    level: { ...level, positions },
    coarseControls: coordinates.slice(0, 3 * old),
    maximumEqualityError,
    converged,
    iterations,
  };
}
