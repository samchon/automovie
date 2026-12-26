import {
  AutoMovieGeometryDenseLinearAlgebraOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanHeadAnatomy,
  IAutoMovieHumanInput,
} from "@automovie/interface";

import { HUMAN_SHOULDER_DATUM_FORWARD } from "../arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD";
import { HUMAN_BODY_RELATIONS } from "../body-anatomy/body-anatomy/HUMAN_BODY_RELATIONS";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import type { HumanMeasureName } from "./HumanMeasureName";
import { holdHumanMeasure } from "./holdHumanMeasure";
import { shiftHumanMeasure } from "./shiftHumanMeasure";

/**
 * The known measures of a person under the names of the joint distribution. A value that
 * can be no measure tells nothing.
 *
 * The distribution knows one side, so a hand or a foot enters as the mean of the two, or
 * as the one that was measured. An arm or a leg enters so where the body
 * states no such measure. Each side keeps its own measures where a body is built.
 *
 * The width over the shoulders was surveyed with no other measure of them. Where no
 * biacromial breadth is stated, it enters as the breadth whose shoulder-to-cervicale-to-shoulder
 * chord (ISO 8559-1 5.4.3) equals the stated across-back shoulder width under the joint
 * distribution's own acromial and cervicale heights.
 *
 * A palm enters only where no hand length was taken. Beside one it says how the hand is
 * divided, which tells nothing of the rest of the body.
 */
export function readHumanMeasures(
  params: Pick<IAutoMovieHumanInput.IParameters, "body" | "head" | "extremities">,
  options?: {
    readonly extra?: Readonly<Partial<Record<HumanMeasureName, number>>>;
    readonly notes?: IAutoMovieConstructionDiagnostic[];
  },
): Partial<Record<HumanMeasureName, number>> {
  const anatomy: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const head: IAutoMovieHumanHeadAnatomy.IInput = params.head ?? {};
  const { hands, arms, feet, legs } = params.extremities ?? {};
  const known: Partial<Record<HumanMeasureName, number>> = {};
  function state(name: HumanMeasureName, ...values: readonly unknown[]): void {
    const measures: readonly number[] = values.filter((value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value > 0);
    if (measures.length > 0)
      known[name] = measures.reduce((sum, value): number => sum + value, 0) / measures.length;
  }
  for (const name of Object.keys(HUMAN_MEASURE_TABLE.female) as HumanMeasureName[])
    if (Object.hasOwn(anatomy, name)) state(name, anatomy[name as keyof IAutoMovieHumanBodyAnatomy]);
  if (options?.extra) {
    for (const [name, value] of Object.entries(options.extra)) {
      if (known[name as HumanMeasureName] === undefined) state(name as HumanMeasureName, value);
    }
  }
  state("headLength", head.length);
  if (head.length !== undefined && head.cephalicIndex !== undefined)
    state("headBreadth", (head.length * head.cephalicIndex) / 100);
  state("headCircumference", head.circumference);
  state("faceWidth", head.faceWidth);
  for (const name of ["handLength", "handBreadth"] as const)
    state(name, hands?.left?.[name], hands?.right?.[name]);
  if (known.handLength === undefined) state("palmLength", hands?.left?.palmLength, hands?.right?.palmLength);
  for (const name of ["footLength", "footBreadth", "ankleHeight"] as const)
    state(name, feet?.left?.[name], feet?.right?.[name]);
  for (const name of ["inseam", "midpatellaHeight"] as const)
    if (known[name] === undefined) state(name, legs?.left?.[name], legs?.right?.[name]);
  for (const name of ["upperArmLength", "forearmLength"] as const)
    if (known[name] === undefined) state(name, arms?.left?.[name], arms?.right?.[name]);
  if (
    known.biacromialBreadth === undefined
    && typeof anatomy.acrossBackShoulderWidth === "number"
    && Number.isFinite(anatomy.acrossBackShoulderWidth)
    && anatomy.acrossBackShoulderWidth > 0
  ) {
    const solved: number | null = solveBiacromialFromBackWidth(
      known,
      anatomy.sex ?? "female",
      anatomy.acrossBackShoulderWidth,
      anatomy.cervicaleForward,
      options?.notes,
    );
    if (solved !== null) state("biacromialBreadth", solved);
  }
  return known;
}

/** Least part of a variance that is a measure's own, matching `estimateHumanMeasures`. */
const LEAST: number = 0.005;

function dot(a: readonly number[], b: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) sum += a[i]! * b[i]!;
  return sum;
}

/**
 * Invert the ISO 8559-1 5.4.3 shoulder-back triangle chord
 * `2 * hypot(biacromial / 2, cervicaleHeight - acromialHeight, shoulderForward - cervicaleForward)`
 * for `biacromialBreadth` using one shared Cholesky factorization.
 *
 * For fixed known measures, the conditional estimates of `stature`, `cervicaleHeight`,
 * and `acromialHeight` are affine in `biacromialBreadth`, so the squared half-chord is
 * an exact convex quadratic. When no positive `biacromialBreadth` can achieve the asked
 * chord within tolerance, records a measured finding and returns `null` so the caller
 * preserves the conditional estimate rather than pinning a clamped breadth.
 */
function solveBiacromialFromBackWidth(
  known: Readonly<Partial<Record<HumanMeasureName, number>>>,
  sex: AutoMovieHumanSex,
  askedBackWidth: number,
  statedCervicaleForward: number | undefined,
  notes?: IAutoMovieConstructionDiagnostic[],
): number | null {
  const sexIndex: 0 | 1 = sex === "female" ? 0 : 1;
  const cervicaleShare: number = HUMAN_BODY_RELATIONS.cervicaleForward.value[sexIndex];
  const table = HUMAN_MEASURE_TABLE[sex];
  const entries: readonly [HumanMeasureName, { readonly mean: number; readonly spread: number; readonly loadings: readonly number[]; readonly own: number }][] =
    Object.entries(table).map(([name, [mean, spread, ...loadings]]) => [
      name as HumanMeasureName,
      { mean: mean!, spread: spread!, loadings, own: Math.max(LEAST, 1 - dot(loadings, loadings)) },
    ]);
  const byName = Object.fromEntries(entries) as Record<
    HumanMeasureName,
    { readonly mean: number; readonly spread: number; readonly loadings: readonly number[]; readonly own: number }
  >;
  const size: number = entries[0]![1].loadings.length;
  const rows: number[][] = Array.from({ length: size }, (_, i): number[] =>
    Array.from({ length: size }, (__, j): number => (i === j ? 1 : 0)));
  const right0: number[] = new Array<number>(size).fill(0);
  const right1: number[] = new Array<number>(size).fill(0);
  for (const [name, { mean, spread, loadings, own }] of entries) {
    if (name === "biacromialBreadth") {
      loadings.forEach((loading, i): void => {
        right0[i]! += (-loading * mean) / spread / own;
        right1[i]! += loading / spread / own;
        loadings.forEach((other, j): void => {
          rows[i]![j]! += (loading * other) / own;
        });
      });
      continue;
    }
    const stated: number | undefined = known[name];
    if (stated === undefined) continue;
    // The breadth and the three heights are bones, which learn of flesh only as far as the survey reaches.
    const value: number = holdHumanMeasure(name, stated - shiftHumanMeasure(name, sex, known.stature), sex, known.stature);
    loadings.forEach((loading, i): void => {
      right0[i]! += (loading * (value - mean)) / spread / own;
      loadings.forEach((other, j): void => {
        rows[i]![j]! += (loading * other) / own;
      });
    });
  }
  const solve: (right: readonly number[]) => number[] =
    AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseCholesky(rows)!;
  const traits0: readonly number[] = solve(right0);
  const traits1: readonly number[] = solve(right1);
  const affine = (name: HumanMeasureName): readonly [intercept: number, slope: number] => {
    const fixed: number | undefined = known[name];
    if (fixed !== undefined) return [fixed, 0];
    const { mean, spread, loadings } = byName[name];
    return [mean + spread * dot(loadings, traits0), spread * dot(loadings, traits1)];
  };
  const [stature0, stature1] = affine("stature");
  const [cervicale0, cervicale1] = affine("cervicaleHeight");
  const [acromial0, acromial1] = affine("acromialHeight");
  const dy0: number = cervicale0 - acromial0;
  const dy1: number = cervicale1 - acromial1;
  const [dz0, dz1]: readonly [number, number] =
    statedCervicaleForward !== undefined && Number.isFinite(statedCervicaleForward)
      ? [HUMAN_SHOULDER_DATUM_FORWARD * stature0 - statedCervicaleForward, HUMAN_SHOULDER_DATUM_FORWARD * stature1]
      : [
          (HUMAN_SHOULDER_DATUM_FORWARD - cervicaleShare) * stature0,
          (HUMAN_SHOULDER_DATUM_FORWARD - cervicaleShare) * stature1,
        ];
  // Q(b) = (chord(b) / 2)^2 = aq * b^2 + bq * b + cq.
  const aq: number = 0.25 + dy1 * dy1 + dz1 * dz1;
  const bq: number = 2 * (dy0 * dy1 + dz0 * dz1);
  const cq: number = dy0 * dy0 + dz0 * dz0;
  const halfTarget: number = askedBackWidth / 2;
  const disc: number = bq * bq - 4 * aq * (cq - halfTarget * halfTarget);
  const bMin: number = Math.max(0, -bq / (2 * aq));
  const minChord: number = 2 * Math.sqrt(Math.max(0, aq * bMin * bMin + bq * bMin + cq));

  const chordAt = (b: number): number =>
    2 * AutoMovieGeometryMath.hypot(b / 2, AutoMovieGeometryMath.hypot(dy0 + dy1 * b, dz0 + dz1 * b));

  if (disc >= 0) {
    const root: number = (-bq + Math.sqrt(disc)) / (2 * aq);
    if (root > 0 && Number.isFinite(root) && Math.abs(chordAt(root) - askedBackWidth) <= 1e-4)
      return root;
  }
  notes?.push({
    node: "body",
    contract: "acrossBackShoulderWidth",
    detail: `Requested across-back shoulder width ${askedBackWidth.toFixed(1)} mm cannot be achieved above the ${minChord.toFixed(1)} mm minimum shoulder-to-cervicale chord for the stated measures; preserving estimated biacromial breadth.`,
  });
  return null;
}
