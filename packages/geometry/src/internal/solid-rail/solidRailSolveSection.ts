import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidDomainContains = AutoMovieGeometrySolidTraceOperations.solidDomainContains;

export function solidRailSolveSection(
  surface: IAutoMovieSolidSurface,
  start: readonly [number, number],
  from: Readonly<AutoMovieVector3Tuple>,
  m: Readonly<AutoMovieVector3Tuple>,
  width: number,
  steps: number,
  rounding: number,
): IAutoMovieResult<[number, number] | null, IAutoMovieGeometryError, null> {
  if (AutoMovieGeometrySolidVector.norm(m) <= 0)
    return refuseGeometry("construction", "The supplied normal cannot define a section plane.", {
      path: "$input.normal",
      value: [...m],
      expected: "A nonzero section-plane normal.",
      fix: "Supply a finite, nonzero normal to the requested section plane.",
    });
  const warnings: IAutoMovieGeometryError[] = [];
  /** Return the settled chart with the warnings from its jet reads. */
  function settled(
    value: [number, number] | null,
  ): IAutoMovieResult.ISuccess<[number, number] | null, IAutoMovieGeometryError> {
    return warnings.length === 0
      ? { success: true, value }
      : { success: true, value, warnings };
  }
  const scale: number = width + AutoMovieGeometrySolidVector.norm(from);
  let x: [number, number] = [start[0], start[1]];
  for (let step: number = 0; step < steps; step++) {
    const sampled = solidDomainJet1(surface, x[0], x[1]);
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    if (!sampled.success)
      return warnings.length === 0 ? sampled : { ...sampled, warnings };
    const j = sampled.value;
    if (j === null) return settled(null);
    const r: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      j.p,
      from,
    );
    const f1: number = AutoMovieGeometrySolidVector.dot(r, m);
    const f2: number = AutoMovieGeometrySolidVector.dot(r, r) - width * width;
    const done: boolean =
      Math.abs(f1) <= rounding * scale &&
      Math.abs(f2) <= 2 * width * rounding * scale;
    const dx: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
      AutoMovieGeometrySolidVector.dot(j.u, m),
      AutoMovieGeometrySolidVector.dot(j.v, m),
      2 * AutoMovieGeometrySolidVector.dot(r, j.u),
      2 * AutoMovieGeometrySolidVector.dot(r, j.v),
      [-f1, -f2],
    );
    if (dx === null) return settled(null);
    let k: number = 1;
    let trial: number = 0;
    while (
      !solidDomainContains(surface, x[0] + k * dx[0]) &&
      trial++ < 20
    )
      k /= 2;
    if (!solidDomainContains(surface, x[0] + k * dx[0])) return settled(null);
    x = [x[0] + k * dx[0], x[1] + k * dx[1]];
    if (done) return settled(x);
  }
  return settled(null);
}
