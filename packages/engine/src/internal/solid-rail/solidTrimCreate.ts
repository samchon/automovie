import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieResult,
  AutoMovieVector3Tuple,
  IAutoMovieBlendCrossJet,
  IAutoMovieLoftContract,
  IAutoMovieSolidFoot,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTrim,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { AutoMovieEngineSolidTrim } from "../../geometry/AutoMovieEngineSolidTrim";
import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineSplineCurve } from "../../geometry/AutoMovieEngineSplineCurve";
import { solidFootOf } from "../solid-join/solidFootOf";
import { solidRibbonOf } from "../solid-join/solidRibbonOf";
import { solidDomainJet } from "../solid-trace/solidDomainJet";
import { solidIntersectionTraceBeyond } from "../solid-trace/solidIntersectionTraceBeyond";
import { SOLID_TRIM_DENSITY } from "./SOLID_TRIM_DENSITY";
import { solidTrimSelfCrossing } from "./solidTrimSelfCrossing";

export function solidTrimCreate(
  surface: IAutoMovieSolidSurface,
  landmarks: readonly Readonly<AutoMovieVector3Tuple>[],
  guesses: readonly AutoMovieEngineSolidTrim.IGuess[],
  tolerance: number,
): IAutoMovieSolidTrim.IResult {
  const producer: string = `solid.trim.${surface.name}`;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  function fail(
    contract: string,
    detail: string,
  ): IAutoMovieSolidTrim.IResult {
    diagnostics.push({ producer, level: 5, contract, detail });
    return { trim: null, diagnostics };
  }
  if (landmarks.length < 4 || guesses.length !== landmarks.length)
    return fail(
      "margin landmarks",
      `${landmarks.length} landmarks and ${guesses.length} guesses; at least 4, one guess each`,
    );

  // The feet.
  const feet: [number, number][] = [];
  for (let m: number = 0; m < landmarks.length; m++) {
    const foot: IAutoMovieSolidFoot.IFoot | null =
      solidFootOf(
        surface,
        landmarks[m]!,
        [guesses[m]!.station, guesses[m]!.phase],
        tolerance,
      );
    if (foot === null)
      return fail(
        "landmark foot",
        `no foot for landmark ${m} at ${landmarks[m]!.join(", ")}`,
      );
    const placement: IAutoMovieResult<null, IAutoMovieGeometryError, null> =
      solidIntersectionTraceBeyond(surface, foot.u);
    if (!placement.success)
      return fail(
        "landmark foot",
        `landmark ${m}'s foot lies past the face: ${readGeometryFailureReason(placement)}`,
      );
    feet.push([foot.u, foot.v]);
  }
  const loop: number[] = AutoMovieEngineSplineCurve.interpolate(feet);
  const count: number = feet.length;
  function at(t: number): [number, number, number, number] {
    return AutoMovieEngineSplineCurve.evaluate(loop, count, t);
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

  // `e = G^-1 (-dv, du)` always lies left of the loop's tangent, since
  // `det[c', G^-1 R c'] = (R c')^T G^-1 (R c') > 0` for the positive definite
  // `G^-1`; the opening is on the left of a counter-clockwise loop, so the
  // loop's signed area in the chart turns `e` toward it.
  let area: number = 0;
  for (
    let i: number = 0, j: number = polygon.length - 1;
    i < polygon.length;
    j = i++
  )
    area += polygon[j]![0] * polygon[i]![1] - polygon[i]![0] * polygon[j]![1];
  const turning: number = area > 0 ? 1 : -1;
  function inside(u: number, v: number): boolean {
    // The phase on the branch nearest the loop's mean, as a root loop does.
    const w: number =
      surface.period === undefined
        ? v
        : v + surface.period * Math.round((mean - v) / surface.period);
    let odd: boolean = false;
    for (
      let i: number = 0, j: number = polygon.length - 1;
      i < polygon.length;
      j = i++
    ) {
      const a: [number, number] = polygon[i]!;
      const b: [number, number] = polygon[j]!;
      if (
        a[0] > u !== b[0] > u &&
        w < ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]) + a[1]
      )
        odd = !odd;
    }
    return odd;
  }

  // Square to the loop in the first fundamental form, of unit world speed,
  // turned toward the opening; null where the chart degenerates.
  function square(t: number): [number, number, number, number] | null {
    const [u, v, du, dv]: [number, number, number, number] = at(t);
    const j: IAutoMovieSolidSurface.IJet | null =
      solidDomainJet(surface, u, v);
    if (j === null) return null;
    const E: number = AutoMovieEngineSolidVector.dot(j.u, j.u);
    const F: number = AutoMovieEngineSolidVector.dot(j.u, j.v);
    const G: number = AutoMovieEngineSolidVector.dot(j.v, j.v);
    const e: [number, number] | null = AutoMovieEngineSolidVector.solve2(
      E,
      F,
      F,
      G,
      [-dv, du],
    );
    if (e === null) return null;
    // Rounding can leave a degenerate metric's quadratic form below zero.
    const squared: number =
      E * e[0] * e[0] + 2 * F * e[0] * e[1] + G * e[1] * e[1];
    if (squared <= 0) return null;
    const speed: number = Math.sqrt(squared);
    const k: number = turning / speed;
    return [u, v, e[0] * k, e[1] * k];
  }
  for (let i: number = 0; i < polygon.length; i++)
    if (square((2 * Math.PI * i) / polygon.length) === null)
      return fail(
        "regular chart",
        `the surface's chart degenerates on the loop at sample ${i}`,
      );
  function ribbon(t: number, a: number): IAutoMovieBlendCrossJet {
    // Sampled regularity does not certify the intervals between samples;
    // the existing zero-direction fallback remains an explicit limitation.
    const [u, v, du, dv]: [number, number, number, number] =
      square(t) ??
      ([...at(t).slice(0, 2), 0, 0] as [number, number, number, number]);
    return solidRibbonOf(surface, u, v, du, dv, a);
  }

  return {
    trim: { surface: surface.name, loop, feet, at, inside, ribbon },
    diagnostics,
  };
}
