import {
  AutoMovieEngineIllinois,
  AutoMovieEngineViewSection,
  AutoMovieEngineViewSectionConic,
} from "@automovie/engine";
import type {
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieViewSection,
} from "@automovie/interface";

/**
 * Prepare only the independently determined normal band; lower-radius closure
 * is a separate request.
 */
export function humanHeadNeckCurvesDefine(
  input: IAutoMovieHumanHeadNeckCurves.IInputs,
  work?: IAutoMovieHumanHeadNeckCurves.IWork,
): IAutoMovieHumanHeadNeckCurves.IDefinition {
  const r: number = input.neck.radius;
  const m: number = input.neck.backSlope;
  const h: number = Math.hypot(1, m);
  const yc: number = input.neck.level;
  const back: number =
    input.neck.x + m * (input.base.cervicaleHeight - yc) - input.neck.back;
  const trials: Map<number, IDefineTrialsEntry> = new Map();
  function normal(
    front: number,
  ): ReturnType<typeof AutoMovieEngineViewSection.measure> {
    const previous: ReturnType<typeof trials.get> = trials.get(front);
    if (previous !== undefined) return previous.measured;
    const source: IAutoMovieViewSection.ISection = section(
      [front, r, back, r],
      work,
    );
    const started: number = performance.now();
    const measured: ReturnType<typeof AutoMovieEngineViewSection.measure> =
      normalLength(source, m);
    if (work !== undefined) {
      work.normalMetric += performance.now() - started;
      work.normalTrials++;
    }
    trials.set(front, { section: source, measured });
    return measured;
  }
  if (back <= 0 || r <= 0)
    throw new Error(
      "Neck mean origin has no positive posterior/lateral source support",
    );
  const frontLo: number = back;
  let frontHi: number = 2 * r;
  const normalTarget: number = 2 * Math.PI * r;
  for (
    let i: number = 0;
    normal(frontHi).lengthMm < normalTarget && i < 64;
    i++
  )
    frontHi *= 2;
  if (
    Math.abs(frontHi) === Infinity ||
    normal(frontLo).lengthMm > normalTarget ||
    normal(frontHi).lengthMm < normalTarget
  )
    throw new Error(
      "Neck normal conic has no selected positive anterior-reach bracket",
    );
  const front: number | null = AutoMovieEngineIllinois.root(
    (candidate: number): number => normal(candidate).lengthMm - normalTarget,
    frontLo,
    frontHi,
    128 * Number.EPSILON * normalTarget,
    64,
  );
  if (front === null || Math.abs(front) === Infinity)
    throw new Error("Neck normal conic has no selected anterior-reach root");
  const extents: IAutoMovieHumanHeadNeckCurves.ISupportExtents = {
    front, left: r, back, right: r,
  };
  const normalMeasured: ReturnType<
    typeof AutoMovieEngineViewSection.measure
  > = normal(front);
  const template: IAutoMovieViewSection.ISection = trials.get(front)!.section;
  const projected: [number, number] = [
    yc - (m * front) / (h * h),
    yc + (m * back) / (h * h),
  ];
  const lower: number = Math.min(...projected);
  const upper: number = Math.max(...projected);
  const first: number = Math.min(
    input.bottom - r,
    input.menton - input.spacing,
    input.base.suprasternaleHeight,
    input.base.sideNeckPointHeight,
    input.base.cervicaleHeight,
  );
  const x0: number = input.neck.x;
  if (
    r <= 0 ||
    lower > upper ||
    upper >= input.menton ||
    upper >= input.tragion ||
    input.tragion >= input.crown
  )
    throw new Error("Neck normal source has no conic band below menton");
  if (
    Math.abs(normalMeasured.lengthMm - normalTarget) >
    128 * Number.EPSILON * Math.max(normalMeasured.lengthMm, normalTarget)
  )
    throw new Error("Neck normal conic computed residual failed admission");

  return {
    input,
    template,
    bottom: first,
    band: [lower, upper],
    planeOrigin: [x0, yc, 0],
    planeNormal: [m / h, 1 / h, 0],
    lateral: r,
    extents,
    normalMeasured,
    slope: m,
  };
}

/**
 * Prepare the actual native conic, including its shared-curvature ends.
 */
function section(
  extents: [number, number, number, number],
  work?: IAutoMovieHumanHeadNeckCurves.IWork,
): IAutoMovieViewSection.ISection {
  const started: number = performance.now();
  const value: IAutoMovieViewSection.ISection =
    AutoMovieEngineViewSection.bare({ extents }, [
      AutoMovieEngineViewSection.ELLIPSE,
      AutoMovieEngineViewSection.ELLIPSE,
      AutoMovieEngineViewSection.ELLIPSE,
      AutoMovieEngineViewSection.ELLIPSE,
    ]);
  const prepared: number = performance.now();
  const fault: string | null =
    AutoMovieEngineViewSectionConic.geometryFault(value);
  if (work !== undefined) {
    work.normalSection += prepared - started;
    work.normalAdmission += performance.now() - prepared;
  }
  if (fault !== null) throw new Error(`Neck original conic: ${fault}`);
  return value;
}

/**
 * Read the unchanged native conic in the exact fixed normal-plane metric. Its
 * original derivative [du/(1+m²), -m*du/(1+m²), dv] has norm
 * hypot(du/hypot(1,m), dv). Two native targets supply a real difference; this
 * is not the former polar GL8 K/2K observation. The engine measure throws
 * when either target admits no length.
 */
function normalLength(
  source: IAutoMovieViewSection.ISection,
  slope: number,
): ReturnType<typeof AutoMovieEngineViewSection.measure> {
  return AutoMovieEngineViewSection.measure(source, [
    1 / Math.hypot(1, slope),
    1,
  ]);
}

interface IDefineTrialsEntry {
  section: IAutoMovieViewSection.ISection;
  measured: ReturnType<typeof AutoMovieEngineViewSection.measure>;
}
