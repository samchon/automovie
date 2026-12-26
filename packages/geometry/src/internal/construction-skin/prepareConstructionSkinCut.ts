import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { mapGeometryFailureReason } from "../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { searchBracketedCrossing } from "../numeric-search/bracketedSearch/searchBracketedCrossing";
import { constructionPhase } from "../scalar-arithmetic/scalarArithmetic/constructionPhase";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import type { ICreateConstructionSkinCutSample } from "./ICreateConstructionSkinCutSample";
import type { IPreparedConstructionSkinCut } from "./IPreparedConstructionSkinCut";
import { expBinary64, logBinary64 } from "../binary64/binary64Operations";

/**
 * Prepare a skin cut with both the public second-order station-jet reader and
 * an internal point-only reader for callers (such as composed split valleys)
 * that only need `(station, point)`.
 */
export function prepareConstructionSkinCut(
  input: IAutoMovieConstructionSkinCut.IInput,
): IAutoMovieResult<IPreparedConstructionSkinCut, IAutoMovieGeometryError, null> {
  const { surface, planes, into }: IAutoMovieConstructionSkinCut.IInput =
    input;
  const turn: number = 2 * Math.PI;
  const m: number = input.samples;
  if (planes.length === 0)
    return refuseGeometry("construction", "the cut has no plane");
  if (m < 8)
    return refuseGeometry(
      "construction",
      `the cut's ${m} samples are fewer than 8`,
    );
  const ordered: number[] =
    into === 1 ? [...input.stations] : [...input.stations].reverse();
  if (ordered.length < 2)
    return refuseGeometry(
      "construction",
      "the face has fewer than two stations",
    );
  const low: number = Math.min(ordered[0]!, ordered[ordered.length - 1]!);
  const high: number = Math.max(ordered[0]!, ordered[ordered.length - 1]!);
  const round: number | undefined = input.round;
  const jet1Reader:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = surface.jet1;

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
  for (let i: number = 0; i < count; ++i) {
    const plane: IAutoMovieConstructionSkinCut.IPlane = planes[i]!;
    nx[i] = plane.normal[0];
    ny[i] = plane.normal[1];
    nz[i] = plane.normal[2];
    px[i] = plane.point[0];
    py[i] = plane.point[1];
    pz[i] = plane.point[2];
  }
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
          const r: number = gRow[i]!;
          if (r === least) {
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
      eRow[i] = expBinary64(-(gRow[i]! - least) / round);
    let sum: number = 0;
    for (let i: number = 0; i < count; ++i) sum += eRow[i]!;
    if (weights !== undefined)
      for (let i: number = 0; i < count; ++i) weights[i] = eRow[i]! / sum;
    return least - round * logBinary64(sum);
  }

  /** Read the residual on the skin at a station and phase using the point-only path. */
  function residual(
    u: number,
    psi: number,
  ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
    const read = solidSurfacePoint(surface, u, psi);
    return read.success ? { ...read, value: field(read.value) } : read;
  }

  /**
   * Sample the residual and its station slope using first-order derivatives
   * when available, falling back to the full surface jet otherwise.
   */
  function sample1(
    u: number,
    psi: number,
  ): IAutoMovieResult<ISkinCutJet1Sample, IAutoMovieGeometryError, null> {
    if (jet1Reader !== undefined) {
      const read = jet1Reader(u, psi);
      if (!read.success) return read;
      const jet1: ISolidSurfaceJet1 = read.value;
      const weights: number[] = weightRow;
      const F: number = field(jet1.p, weights);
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
          jet1,
          fullJet: null,
          weights,
          gradient,
          F,
          Fu: AutoMovieGeometrySolidVector.dot(gradient, jet1.u),
        },
      };
    }
    const read = surface.jet(u, psi);
    if (!read.success) return read;
    const jet: IAutoMovieSolidSurface.IJet = read.value;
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
        jet1: jet,
        fullJet: jet,
        weights,
        gradient,
        F,
        Fu: AutoMovieGeometrySolidVector.dot(gradient, jet.u),
      },
    };
  }

  /**
   * Upgrade a converged first-order sample to a full second-order sample for
   * implicit curvature derivatives.
   */
  function upgradeSample(
    solved: IAutoMovieResult.ISuccess<
      ISkinCutJet1Sample,
      IAutoMovieGeometryError
    >,
    psi: number,
  ): IAutoMovieResult<
    ICreateConstructionSkinCutSample,
    IAutoMovieGeometryError,
    null
  > {
    const s: ISkinCutJet1Sample = solved.value;
    if (s.fullJet !== null)
      return {
        ...solved,
        value: {
          u: s.u,
          jet: s.fullJet,
          weights: s.weights,
          gradient: s.gradient,
          F: s.F,
          Fu: s.Fu,
        },
      };
    const read = surface.jet(s.u, psi);
    if (!read.success) return read;
    const jet: IAutoMovieSolidSurface.IJet = read.value;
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
        u: s.u,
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
    for (let i: number = 0; i < count; ++i) {
      const plane: IAutoMovieConstructionSkinCut.IPlane = planes[i]!;
      sum +=
        weights[i]! *
        AutoMovieGeometrySolidVector.dot(plane.normal, a) *
        AutoMovieGeometrySolidVector.dot(plane.normal, b);
    }
    return (
      -(
        sum -
        AutoMovieGeometrySolidVector.dot(gradient, a) *
          AutoMovieGeometrySolidVector.dot(gradient, b)
      ) / round
    );
  }

  /** Find the first root from the facing end, bracketed by the stations. */
  function bracketed(
    psi: number,
  ): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
    let before: number = ordered[0]!;
    const initial = residual(before, psi);
    if (!initial.success) return initial;
    let beforeValue: number = initial.value;
    if (beforeValue >= 0)
      return refuseGeometry(
        "construction",
        `at phase ${psi} rad the skin is already inside the cut at the end that faces the band`,
      );
    for (let i: number = 1; i < ordered.length; ++i) {
      const here: number = ordered[i]!;
      const end = residual(here, psi);
      if (!end.success) return end;
      const endValue: number = end.value;
      if (endValue > 0) {
        const rising: boolean = before < here;
        // Over falling stations the kept side lies below the root, and the turned residual still rises.
        const crossing = searchBracketedCrossing<IAutoMovieGeometryError>({
          f: (u: number) => {
            const read = residual(u, psi);
            return read.success && !rising ? { ...read, value: -read.value } : read;
          },
          past: (value: number): boolean => (rising ? value > 0 : value >= 0),
          low: Math.min(before, here),
          high: Math.max(before, here),
          known: rising ? { low: beforeValue, high: endValue } : { low: -endValue, high: -beforeValue },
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
      beforeValue = endValue;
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
    const root: IAutoMovieResult<number, IAutoMovieGeometryError, null> =
      bracketed(psi);
    if (!root.success) return root;
    const sampled = sample1(root.value, psi);
    if (!sampled.success) return sampled;
    if (into * sampled.value.Fu <= 0)
      return refuseGeometry(
        "construction",
        `at phase ${psi} rad the skin is tangent to the cut`,
      );
    table.push(root.value);
  }

  /** Solve the root at a phase using first-order Newton from admitted roots, else bracket. */
  function solve1(
    psi: number,
  ): IAutoMovieResult<ISkinCutJet1Sample, IAutoMovieGeometryError, null> {
    const x: number = constructionPhase(psi, turn) * (m / turn);
    const k: number = Math.min(m - 1, Math.floor(x));
    const f: number = x - k;
    let u: number = table[k]! * (1 - f) + table[(k + 1) % m]! * f;
    for (let step: number = 0; step < 24; ++step) {
      const read = sample1(u, psi);
      if (!read.success) return read;
      const { F, Fu }: ISkinCutJet1Sample = read.value;
      if (into * Fu <= 0) break;
      const next: number = u - F / Fu;
      if (next < low || next > high) break;
      if (Math.abs(next - u) <= 4 * Number.EPSILON * Math.max(1, Math.abs(u)))
        return Object.is(next, u) ? read : sample1(next, psi);
      u = next;
    }
    const root: IAutoMovieResult<number, IAutoMovieGeometryError, null> =
      bracketed(psi);
    return root.success
      ? sample1(root.value, psi)
      : mapGeometryFailureReason(
          root,
          (reason) => `${surface.name}'s cut: ${reason}`,
        );
  }

  const cut: IAutoMovieConstructionSkinCut.ICut = {
    reach: { minimum: Math.min(...table), maximum: Math.max(...table) },
    at(
      psi: number,
    ): IAutoMovieResult<
      IAutoMovieConstructionSkinCut.IStationJet,
      IAutoMovieGeometryError,
      null
    > {
      const solved1 = solve1(psi);
      if (!solved1.success) return solved1;
      if (into * solved1.value.Fu <= 0)
        return refuseGeometry(
          "construction",
          `${surface.name}'s cut: at phase ${psi} rad the skin is tangent to the cut`,
          { path: "phase", value: psi },
        );
      const solved = upgradeSample(solved1, psi);
      if (!solved.success) return solved;
      const { u, jet, gradient, weights, Fu }: ICreateConstructionSkinCutSample =
        solved.value;
      if (into * Fu <= 0)
        return refuseGeometry(
          "construction",
          `${surface.name}'s cut: at phase ${psi} rad the skin is tangent to the cut`,
          { path: "phase", value: psi },
        );
      const first: number =
        -AutoMovieGeometrySolidVector.dot(gradient, jet.v) / Fu;
      const Fuu: number =
        quadratic(jet.u, jet.u, gradient, weights) +
        AutoMovieGeometrySolidVector.dot(gradient, jet.uu);
      const Fuv: number =
        quadratic(jet.u, jet.v, gradient, weights) +
        AutoMovieGeometrySolidVector.dot(gradient, jet.uv);
      const Fvv: number =
        quadratic(jet.v, jet.v, gradient, weights) +
        AutoMovieGeometrySolidVector.dot(gradient, jet.vv);
      return {
        ...solved,
        value: {
          station: u,
          first,
          second: -(Fvv + 2 * Fuv * first + Fuu * first * first) / Fu,
          skin: jet,
        },
      };
    },
  };

  function pointAt(
    psi: number,
  ): IAutoMovieResult<
    { readonly station: number; readonly point: AutoMovieVector3Tuple },
    IAutoMovieGeometryError,
    null
  > {
    const solved1 = solve1(psi);
    if (!solved1.success) return solved1;
    if (into * solved1.value.Fu <= 0)
      return refuseGeometry(
        "construction",
        `${surface.name}'s cut: at phase ${psi} rad the skin is tangent to the cut`,
        { path: "phase", value: psi },
      );
    const p: AutoMovieVector3Tuple = solved1.value.jet1.p;
    return {
      ...solved1,
      value: {
        station: solved1.value.u,
        point: [p[0], p[1], p[2]],
      },
    };
  }

  function jet1At(
    psi: number,
  ): IAutoMovieResult<
    {
      readonly station: number;
      readonly first: number;
      readonly jet1: ISolidSurfaceJet1;
    },
    IAutoMovieGeometryError,
    null
  > {
    const solved1 = solve1(psi);
    if (!solved1.success) return solved1;
    const { u, jet1, gradient, Fu }: ISkinCutJet1Sample = solved1.value;
    if (into * Fu <= 0)
      return refuseGeometry(
        "construction",
        `${surface.name}'s cut: at phase ${psi} rad the skin is tangent to the cut`,
        { path: "phase", value: psi },
      );
    const first: number =
      -AutoMovieGeometrySolidVector.dot(gradient, jet1.v) / Fu;
    return {
      ...solved1,
      value: {
        station: u,
        first,
        jet1,
      },
    };
  }

  return { success: true, value: { cut, pointAt, jet1At } };
}

interface ISkinCutJet1Sample {
  readonly u: number;
  readonly jet1: ISolidSurfaceJet1;
  readonly fullJet: IAutoMovieSolidSurface.IJet | null;
  readonly weights: number[];
  readonly gradient: AutoMovieVector3Tuple;
  readonly F: number;
  readonly Fu: number;
}
