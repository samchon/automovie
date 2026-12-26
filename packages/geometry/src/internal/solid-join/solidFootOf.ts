import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidFoot } from "../../geometry/solid/IAutoMovieSolidFoot";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { solidDomainContains } from "../solid-trace/solidDomainContains";
import { solidDomainJet } from "../solid-trace/solidDomainJet";
import type { ISolidFootJet } from "./ISolidFootJet";
import { SOLID_FOOT_STEPS } from "./SOLID_FOOT_STEPS";

export function solidFootOf(
  surface: IAutoMovieSolidSurface,
  q: Readonly<AutoMovieVector3Tuple>,
  guess: readonly [number, number],
  tolerance: number,
  outJet?: ISolidFootJet,
): IAutoMovieResult<IAutoMovieSolidFoot.IFoot | null, IAutoMovieGeometryError, null> {
  if (
    !Number.isFinite(tolerance) ||
    tolerance < 0 ||
    !Number.isFinite(guess[0]) ||
    !Number.isFinite(guess[1]) ||
    !Number.isFinite(q[0]) ||
    !Number.isFinite(q[1]) ||
    !Number.isFinite(q[2])
  )
    return { success: true, value: null };
  let u: number = guess[0];
  let v: number = guess[1];
  const warnings: IAutoMovieGeometryError[] = [];

  for (let step: number = 0; step < SOLID_FOOT_STEPS; step++) {
    const sampled = solidDomainJet(surface, u, v);
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    if (!sampled.success)
      return warnings.length === 0 ? sampled : { ...sampled, warnings };
    const j = sampled.value;
    if (j === null) return settled(null);
    const r: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(j.p, q);
    const lu: number | null = tangentLength(j.u);
    const lv: number | null = tangentLength(j.v);
    if (lu === null || lv === null) return settled(null);
    const gu: number = AutoMovieGeometrySolidVector.dot(r, j.u);
    const gv: number = AutoMovieGeometrySolidVector.dot(r, j.v);
    if (Math.abs(gu) / lu <= tolerance && Math.abs(gv) / lv <= tolerance) {
      if (outJet !== undefined) outJet.value = j;
      return settled({
        u,
        v,
        point: j.p,
        distance: AutoMovieGeometrySolidVector.norm(r),
      });
    }

    // Newton on the full Hessian where it is positive definite, otherwise
    // Gauss-Newton on the first fundamental form.
    const E: number = AutoMovieGeometrySolidVector.dot(j.u, j.u);
    const F: number = AutoMovieGeometrySolidVector.dot(j.u, j.v);
    const G: number = AutoMovieGeometrySolidVector.dot(j.v, j.v);
    let a: number = E + AutoMovieGeometrySolidVector.dot(r, j.uu);
    let b: number = F + AutoMovieGeometrySolidVector.dot(r, j.uv);
    let d: number = G + AutoMovieGeometrySolidVector.dot(r, j.vv);
    if (a <= 0 || a * d - b * b <= 0) {
      a = E;
      b = F;
      d = G;
    }
    const delta: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
      a,
      b,
      b,
      d,
      [-gu, -gv],
    );
    if (delta === null) return settled(null);

    // Bound the step: its world length under the first fundamental form at
    // most the current distance.
    const length: number = Math.sqrt(
      Math.max(
        0,
        E * (delta[0] * delta[0]) + 2 * F * delta[0] * delta[1] + G * (delta[1] * delta[1]),
      ),
    );
    const bound: number = Math.max(
      AutoMovieGeometrySolidVector.norm(r),
      tolerance,
    );
    let k: number = length > bound && length > 0 ? bound / length : 1;
    let trial: number = 0;
    while (
      !solidDomainContains(surface, u + k * delta[0]) &&
      trial++ < 20
    )
      k /= 2;
    if (!solidDomainContains(surface, u + k * delta[0])) return settled(null);
    u += k * delta[0];
    v += k * delta[1];
  }
  return settled(null);

  // The residual needs a unit direction for each tangent. Its largest
  // projection survives even when the tangent length is subnormal.
  function tangentLength(tangent: AutoMovieVector3Tuple): number | null {
    const length: number = AutoMovieGeometrySolidVector.norm(tangent);
    const projection: number = Math.max(
      Math.abs(tangent[0]), Math.abs(tangent[1]), Math.abs(tangent[2]),
    );
    return projection / length > 0 ? length : null;
  }

  function settled(
    value: IAutoMovieSolidFoot.IFoot | null,
  ): IAutoMovieResult.ISuccess<IAutoMovieSolidFoot.IFoot | null, IAutoMovieGeometryError> {
    return warnings.length === 0
      ? { success: true, value }
      : { success: true, value, warnings };
  }
}
