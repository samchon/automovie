import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSkinCut,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { mapGeometryFailureReason } from "../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { searchBracketedCrossing } from "../numeric-search/bracketedSearch/searchBracketedCrossing";
import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";
import type { ICreateConstructionSkinCutSample } from "./ICreateConstructionSkinCutSample";

export function createConstructionSkinCut(
  input: IAutoMovieConstructionSkinCut.IInput,
): IAutoMovieResult<IAutoMovieConstructionSkinCut.ICut, IAutoMovieGeometryError, null> {
  const { surface, planes, into }: IAutoMovieConstructionSkinCut.IInput =
    input;
  const turn: number = 2 * Math.PI;
  const m: number = input.samples;
  if (planes.length === 0)
    return refuseGeometry("construction", "the cut has no plane");
  if (m < 8)
    return refuseGeometry("construction", `the cut's ${m} samples are fewer than 8`);
  const ordered: number[] =
    into === 1 ? [...input.stations] : [...input.stations].reverse();
  if (ordered.length < 2)
    return refuseGeometry("construction", "the face has fewer than two stations");
  const low: number = Math.min(ordered[0]!, ordered[ordered.length - 1]!);
  const high: number = Math.max(ordered[0]!, ordered[ordered.length - 1]!);
  const round: number | undefined = input.round;

  // Plane coefficients staged flat once, so each field reading reuses the
  // same lane arrays and work rows instead of mapping the planes anew; only
  // the returned sample keeps its own gradient and (single-live) weights row.
  const count: number = planes.length;
  const nx: Float64Array = new Float64Array(count);
  const ny: Float64Array = new Float64Array(count);
  const nz: Float64Array = new Float64Array(count);
  const px: Float64Array = new Float64Array(count);
  const py: Float64Array = new Float64Array(count);
  const pz: Float64Array = new Float64Array(count);
  planes.forEach(
    (plane: IAutoMovieConstructionSkinCut.IPlane, i: number): void => {
      nx[i] = plane.normal[0];
      ny[i] = plane.normal[1];
      nz[i] = plane.normal[2];
      px[i] = plane.point[0];
      py[i] = plane.point[1];
      pz[i] = plane.point[2];
    },
  );
  const gRow: Float64Array = new Float64Array(count);
  const eRow: Float64Array = new Float64Array(count);
  const weightRow: number[] = new Array<number>(count).fill(0);

  /**
   * Read the cut field's residual at a point.
   *
   * `weights` is filled only for Newton's slope or the final station's
   * derivatives.
   */
  function field(p: readonly number[], weights?: number[]): number {
    for (let i: number = 0; i < count; ++i)
      gRow[i] =
        nx[i]! * (p[0]! - px[i]!) +
        ny[i]! * (p[1]! - py[i]!) +
        nz[i]! * (p[2]! - pz[i]!);
    let least: number = gRow[0]!;
    for (let i: number = 1; i < count; ++i) least = Math.min(least, gRow[i]!);
    if (round === undefined) {
      if (weights !== undefined) {
        let first: number = 0;
        for (let i: number = 0; i < count; ++i) {
          const residual: number = gRow[i]!;
          if (residual === least) {
            first = i;
            break;
          }
        }
        for (let i: number = 0; i < count; ++i)
          weights[i] = i === first ? 1 : 0;
      }
      return least;
    }
    for (let i: number = 0; i < count; ++i)
      eRow[i] = Math.exp(-(gRow[i]! - least) / round);
    let sum: number = 0;
    for (let i: number = 0; i < count; ++i) sum += eRow[i]!;
    if (weights !== undefined)
      for (let i: number = 0; i < count; ++i) weights[i] = eRow[i]! / sum;
    return least - round * Math.log(sum);
  }
  /** Read the residual on the skin at a station and phase. */
  function residual(
    u: number,
    psi: number,
  ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
    const read = surface.jet(u, psi);
    return read.success ? { ...read, value: field(read.value.p) } : read;
  }

  /**
   * Sample the residual and its station slope at a station and phase.
   *
   * The chart's jet is kept for the implicit derivatives at the root.
   */
  function sample(
    u: number,
    psi: number,
  ): IAutoMovieResult<ICreateConstructionSkinCutSample, IAutoMovieGeometryError, null> {
    const read = surface.jet(u, psi);
    if (!read.success) return read;
    const jet: IAutoMovieSolidSurface.IJet = read.value;
    // The weights row is rewritten by every sample; only the latest sample's
    // row is ever read, by the caller that asked for that sample.
    const weights: number[] = weightRow;
    const F: number = field(jet.p, weights);
    const gradient: AutoMovieVector3Tuple = [0, 0, 0];
    for (let i: number = 0; i < count; ++i) {
      gradient[0] += weights[i]! * nx[i]!;
      gradient[1] += weights[i]! * ny[i]!;
      gradient[2] += weights[i]! * nz[i]!;
    }
    return {
      ...read,
      value: {
        u,
        jet,
        weights,
        gradient,
        F,
        Fu: AutoMovieGeometrySolidVector.dot(gradient, jet.u),
      },
    };
  }

  /** Read the region's Hessian along two tangent directions. */
  function quadratic(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    gradient: AutoMovieVector3Tuple,
    weights: readonly number[],
  ): number {
    if (round === undefined) return 0;
    let sum: number = 0;
    planes.forEach(
      (plane: IAutoMovieConstructionSkinCut.IPlane, i: number): void => {
        sum += weights[i]! * AutoMovieGeometrySolidVector.dot(plane.normal, a) * AutoMovieGeometrySolidVector.dot(plane.normal, b);
      },
    );
    return -(sum -
      AutoMovieGeometrySolidVector.dot(gradient, a) * AutoMovieGeometrySolidVector.dot(gradient, b)) /
      round;
  }

  /** Find the first root from the facing end, bracketed by the stations. */
  function bracketed(
    psi: number,
  ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
    let before: number = ordered[0]!;
    const initial = residual(before, psi);
    if (!initial.success) return initial;
    if (initial.value >= 0)
      return refuseGeometry("construction", `at phase ${psi} rad the skin is already inside the cut at the end that faces the band`);
    for (let i: number = 1; i < ordered.length; ++i) {
      const here: number = ordered[i]!;
      const end = residual(here, psi);
      if (!end.success) return end;
      if (end.value > 0) {
        const rising: boolean = before < here;
        const crossing = searchBracketedCrossing<IAutoMovieGeometryError>({
          f: (u: number) => {
            const read = residual(u, psi);
            return read.success
              ? { ...read, value: read.value > 0 === rising ? 1 : 0 }
              : read;
          },
          past: (value: number): boolean => value > 0,
          low: Math.min(before, here),
          high: Math.max(before, here),
          known: { low: 0, high: 1 },
          tolerance: Math.abs(here - before) * powBinary64(2, -200),
        });
        return crossing.success
          ? {
              ...crossing,
              value: rising ? crossing.value.high : crossing.value.low,
            }
          : crossing;
      }
      before = here;
    }
    return refuseGeometry(
      "construction",
      `at phase ${psi} rad the skin never enters the cut inside its domain [${low}, ${high}] mm`,
    );
  }

  // The admitted roots at the sample phases.
  const table: number[] = [];
  for (let k: number = 0; k < m; ++k) {
    const psi: number = (turn * k) / m;
    const root: IAutoMovieResult<number, IAutoMovieGeometryError, null> = bracketed(
      psi,
    );
    if (!root.success) return root;
    const sampled = sample(root.value, psi);
    if (!sampled.success) return sampled;
    if (into * sampled.value.Fu <= 0)
      return refuseGeometry("construction", `at phase ${psi} rad the skin is tangent to the cut`);
    table.push(root.value);
  }

  /** Solve the root at a phase: Newton from admitted roots, else bracket. */
  function solve(
    psi: number,
  ): IAutoMovieResult<ICreateConstructionSkinCutSample, IAutoMovieGeometryError, null> {
    const x: number = constructionPhase(psi, turn) * (m / turn);
    const k: number = Math.min(m - 1, Math.floor(x));
    const f: number = x - k;
    let u: number = table[k]! * (1 - f) + table[(k + 1) % m]! * f;
    for (let step: number = 0; step < 24; ++step) {
      const read = sample(u, psi);
      if (!read.success) return read;
      const { F, Fu }: ICreateConstructionSkinCutSample = read.value;
      if (into * Fu <= 0) break;
      const next: number = u - F / Fu;
      if (next < low || next > high) break;
      if (Math.abs(next - u) <= 4 * Number.EPSILON * Math.max(1, Math.abs(u)))
        return Object.is(next, u) ? read : sample(next, psi);
      u = next;
    }
    const root: IAutoMovieResult<number, IAutoMovieGeometryError, null> = bracketed(
      psi,
    );
    return root.success
      ? sample(root.value, psi)
      : mapGeometryFailureReason(
          root,
          (reason) => `${surface.name}'s cut: ${reason}`,
        );
  }
  const value: IAutoMovieConstructionSkinCut.ICut = {
    reach: { minimum: Math.min(...table), maximum: Math.max(...table) },
    at(
      psi: number,
    ): IAutoMovieResult<IAutoMovieConstructionSkinCut.IStationJet, IAutoMovieGeometryError, null> {
      if (!Number.isFinite(psi))
        return refuseGeometry("construction", `${surface.name}'s cut requires a finite phase`, { path: "phase", value: psi });
      const solved = solve(psi);
      if (!solved.success) return solved;
      const { u, jet, gradient, weights, Fu }: ICreateConstructionSkinCutSample = solved.value;
      if (into * Fu <= 0)
        return refuseGeometry(
          "construction",
          `${surface.name}'s cut: at phase ${psi} rad the skin is tangent to the cut`,
          { path: "phase", value: psi },
        );
      const first: number = -AutoMovieGeometrySolidVector.dot(gradient, jet.v) / Fu;
      const Fuu: number =
        quadratic(jet.u, jet.u, gradient, weights) + AutoMovieGeometrySolidVector.dot(gradient, jet.uu);
      const Fuv: number =
        quadratic(jet.u, jet.v, gradient, weights) + AutoMovieGeometrySolidVector.dot(gradient, jet.uv);
      const Fvv: number =
        quadratic(jet.v, jet.v, gradient, weights) + AutoMovieGeometrySolidVector.dot(gradient, jet.vv);
      return {
        ...solved,
        value: { station: u, first, second: -(Fvv + 2 * Fuv * first + Fuu * first * first) / Fu },
      };
    },
  };
  return { success: true, value };
}
