import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftContract,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySplineCurve } from "../../geometry/curve/AutoMovieGeometrySplineCurve";
import type { AutoMovieGeometrySolidTrim } from "../../geometry/solid/AutoMovieGeometrySolidTrim";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTrim } from "../../geometry/solid/IAutoMovieSolidTrim";
import * as AutoMovieGeometryPlanarAreaOperations from "../../operations/AutoMovieGeometryPlanarAreaOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidJoinOperations from "../../operations/AutoMovieGeometrySolidJoinOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { placeInRing } from "../planar-outline/placeInRing";
import { solidRibbonFromJet } from "../solid-join/solidRibbonFromJet";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import { solidIntersectionTraceBeyond } from "../solid-trace/solidIntersectionTraceBeyond";
import { SOLID_TRIM_DENSITY } from "./SOLID_TRIM_DENSITY";
import { solidTrimSelfCrossing } from "./solidTrimSelfCrossing";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const measureTuplePlanarArea = AutoMovieGeometryPlanarAreaOperations.measureTuplePlanarArea;
const solidFootOf = AutoMovieGeometrySolidJoinOperations.solidFootOf;
const solidDomainContains = AutoMovieGeometrySolidTraceOperations.solidDomainContains;

export function solidTrimCreate(
  surface: IAutoMovieSolidSurface,
  landmarks: readonly Readonly<AutoMovieVector3Tuple>[],
  guesses: readonly AutoMovieGeometrySolidTrim.IGuess[],
  tolerance: number,
): IAutoMovieSolidTrim.IResult {
  const producer: string = `solid.trim.${surface.name}`;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const warnings: IAutoMovieGeometryError[] = [];
  function fail(
    contract: string,
    detail: string,
    errors?: readonly IAutoMovieGeometryError[],
  ): IAutoMovieSolidTrim.IResult {
    diagnostics.push({ producer, level: 5, contract, detail });
    return {
      trim: null,
      diagnostics,
      ...(errors === undefined ? {} : { errors }),
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
  if (landmarks.length < 4 || guesses.length !== landmarks.length)
    return fail(
      "margin landmarks",
      `${landmarks.length} landmarks and ${guesses.length} guesses; at least 4, one guess each`,
    );
  if (!Number.isFinite(tolerance) || tolerance < 0)
    return fail(
      "margin tolerance",
      `trim foot tolerance ${tolerance} must be nonnegative and finite`,
    );

  // The feet.
  const feet: [number, number][] = [];
  for (let m: number = 0; m < landmarks.length; m++) {
    const sampled = solidFootOf(
      surface,
      landmarks[m]!,
      [guesses[m]!.station, guesses[m]!.phase],
      tolerance,
    );
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    if (!sampled.success)
      return fail("landmark foot", `landmark ${m}: ${readGeometryFailureReason(sampled)}`, sampled.errors);
    const foot = sampled.value;
    if (foot === null)
      return fail(
        "landmark foot",
        `no foot for landmark ${m} at ${landmarks[m]!.join(", ")}`,
      );
    const placement: IAutoMovieResult<null, IAutoMovieGeometryError, null> =
      solidIntersectionTraceBeyond(surface, foot.u);
    if (placement.warnings !== undefined) warnings.push(...placement.warnings);
    if (!placement.success)
      return fail(
        "landmark foot",
        `landmark ${m}'s foot lies past the face: ${readGeometryFailureReason(placement)}`,
        placement.errors,
      );
    feet.push([foot.u, foot.v]);
  }
  const loop: number[] = AutoMovieGeometrySplineCurve.interpolate(feet);
  const count: number = feet.length;
  function at(t: number): [number, number, number, number] {
    return AutoMovieGeometrySplineCurve.evaluate(loop, count, t);
  }

  // The dense polygon the inside test and the crossing check read.
  const polygon: [number, number][] = Array.from(
    { length: count * SOLID_TRIM_DENSITY },
    (_: unknown, i: number): [number, number] => {
      const p: [number, number, number, number] = at(
        (2 * Math.PI * i) / (count * SOLID_TRIM_DENSITY),
      );
      return [p[0], p[1]];
    },
  );
  const crossing: number = solidTrimSelfCrossing(polygon);
  if (crossing >= 0)
    return fail(
      "simple margin",
      `the loop through the landmarks crosses itself at sample ${crossing}`,
    );
  const mean: number =
    polygon.reduce(
      (sum: number, p: [number, number]): number => sum + p[1],
      0,
    ) / polygon.length;
  let minU: number = Infinity;
  let maxU: number = -Infinity;
  for (let i: number = 0; i < polygon.length; ++i) {
    const uVal: number = polygon[i]![0];
    if (uVal < minU) minU = uVal;
    if (uVal > maxU) maxU = uVal;
  }

  // `e = G^-1 (-dv, du)` always lies left of the loop's tangent, since
  // `det[c', G^-1 R c'] = (R c')^T G^-1 (R c') > 0` for the positive definite
  // `G^-1`; the opening is on the left of a counter-clockwise loop, so the
  // loop's signed area in the chart turns `e` toward it.
  const turning: number = measureTuplePlanarArea(polygon) > 0 ? 1 : -1;
  function inside(u: number, v: number): boolean {
    if (u < minU || u > maxU) return false;
    // The phase on the branch nearest the loop's mean, as a root loop does.
    const w: number =
      surface.period === undefined
        ? v
        : v + surface.period * Math.round((mean - v) / surface.period);
    return placeInRing([u, w], polygon) > 0;
  }

  // Square to the loop in the first fundamental form, of unit world speed,
  // turned toward the opening; null where the chart degenerates.
  function square(
    t: number,
  ): IAutoMovieResult<ITrimDirection | null, IAutoMovieGeometryError, null> {
    const [u, v, du, dv]: [number, number, number, number] = at(t);
    const sampled: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
      surface,
      u,
      v,
    );
    if (!sampled.success) return sampled;
    const j = sampled.value;
    if (j === null) return { ...sampled, value: null };
    const E: number = AutoMovieGeometrySolidVector.dot(j.u, j.u);
    const F: number = AutoMovieGeometrySolidVector.dot(j.u, j.v);
    const G: number = AutoMovieGeometrySolidVector.dot(j.v, j.v);
    const e: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
      E,
      F,
      F,
      G,
      [-dv, du],
    );
    if (e === null) return { ...sampled, value: null };
    // Rounding can leave a degenerate metric's quadratic form below zero.
    const squared: number =
      E * e[0] * e[0] + 2 * F * e[0] * e[1] + G * e[1] * e[1];
    if (squared <= 0) return { ...sampled, value: null };
    const speed: number = Math.sqrt(squared);
    const k: number = turning / speed;
    return { ...sampled, value: { u, v, du: e[0] * k, dv: e[1] * k } };
  }
  for (let i: number = 0; i < polygon.length; i++) {
    const sampled = square((2 * Math.PI * i) / polygon.length);
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    if (!sampled.success)
      return fail("regular chart", `sample ${i}: ${readGeometryFailureReason(sampled)}`, sampled.errors);
    if (sampled.value === null)
      return fail(
        "regular chart",
        `the surface's chart degenerates on the loop at sample ${i}`,
      );
  }
  function ribbon(
    t: number,
    a: number,
  ): ReturnType<IAutoMovieSolidTrim.ITrim["ribbon"]> {
    // Read `surface.jet(u, v)` once to compute both the transverse direction
    // and the G2 cross-jet ribbon instead of sampling the surface twice.
    const [u, v, du, dv]: [number, number, number, number] = at(t);
    const sampled: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
      u,
      v,
    );
    if (!sampled.success) return sampled;
    const j: IAutoMovieSolidSurface.IJet = sampled.value;
    let dirU: number = 0;
    let dirV: number = 0;
    if (solidDomainContains(surface, u)) {
      const E: number = AutoMovieGeometrySolidVector.dot(j.u, j.u);
      const F: number = AutoMovieGeometrySolidVector.dot(j.u, j.v);
      const G: number = AutoMovieGeometrySolidVector.dot(j.v, j.v);
      const e: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
        E,
        F,
        F,
        G,
        [-dv, du],
      );
      if (e !== null) {
        const squared: number =
          E * e[0] * e[0] + 2 * F * e[0] * e[1] + G * e[1] * e[1];
        if (squared > 0) {
          const k: number = turning / Math.sqrt(squared);
          dirU = e[0] * k;
          dirV = e[1] * k;
        }
      }
    }
    const cross: ReturnType<typeof solidRibbonFromJet> = solidRibbonFromJet(
      j,
      dirU,
      dirV,
      a,
    );
    return sampled.warnings === undefined
      ? { success: true, value: cross }
      : { success: true, value: cross, warnings: [...sampled.warnings] };
  }

  return {
    trim: { surface: surface.name, loop, feet, at, inside, ribbon },
    diagnostics,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

/** Point and normalized transverse direction of the trim on its chart. */
interface ITrimDirection {
  u: number;
  v: number;
  du: number;
  dv: number;
}
