import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;
const locateCompiledArc = AutoMovieGeometryConicOperations.locateCompiledArc;
const solveCompiledArcRay = AutoMovieGeometryConicOperations.solveCompiledArcRay;

const TWO_PI: number = 2 * Math.PI;

/**
 * Reduce `phi`, binary-search the owning arc, and solve the ray intersection
 * into {@link CHAIN_RAY_HIT} with zero heap allocations.
 */
export function solveChainRay(
  compiled: ICompiledChainSection,
  phi: number,
): boolean {
  const first: number = compiled.first;
  let offset: number = (phi - first) % TWO_PI;
  if (offset < 0) offset += TWO_PI;
  const p: number = first + offset;

  const arc: number = locateCompiledArc(
    compiled.spanStart,
    compiled.count,
    p,
    0,
  );
  return solveCompiledArcRay(compiled, arc, p, cosBinary64(p), sinBinary64(p));
}
