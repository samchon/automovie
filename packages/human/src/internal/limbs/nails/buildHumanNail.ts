import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNail,
} from "@automovie/interface";

import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { humanNailStep } from "../../digit/nail/humanNailStep";
import { normalizeHumanDirection as unit } from "../../kinematics/direction/normalizeHumanDirection";
import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";
import type { IHumanNailSolverParams } from "./IHumanNailSolverParams";
import { humanNailSinkClosedForm } from "./humanNailSinkClosedForm";
import { isUsableHumanNailSkinGrid } from "./isUsableHumanNailSkinGrid";

/** Quarter-ellipse conic shoulder `sqrt(2) - 1` (`Derived`). */
const ELLIPSE: number = Math.SQRT2 - 1;

/** Golden-section contraction ratio `(sqrt(5) - 1) / 2` (`Derived`). */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * Construct a complete biometric nail unit (rigid dorsal plate conic loft,
 * nail-bed relief net, close-up free-edge step strip, anatomical nail frame,
 * and plan outline) on any distal digit skin surface.
 *
 * Mathematical and anatomical basis:
 * - Reads joint breadth `B` and distal length `T` directly from the digit skin
 *   in the distal phalanx frame; sets plate width `W = proportions.width * B`
 *   and proximal fold station `x_f = T - W / proportions.aspect` (`Source`
 *   biometric ratios, `Derived` placement).
 * - Aligns the rigid nail frame over `solver.bedFrameStations` longitudinal
 *   stations via Broyden rank-one secant coupling of midline slope, lateral
 *   shift, and Bayesian MAP roll minimizing
 *   `(turn / (skinFitRmsMm / halfWidth))^2 + (roll / spread)^2` (`Derived`
 *   MAP estimator weighing skin-edge levelling against the axial-roll prior).
 * - Clamps plate width if dorsal wrap depth exceeds `proportions.wrap` of
 *   mid-bed digit height (`Source`: Ha et al. 2024 axial ultrasound wrap law).
 * - Sets longitudinal pitch along the taut dorsal envelope from the proximal
 *   fold (raised if needed to keep the relief's three outer B-spline border
 *   rings zero before the tip) and transfers the digit's longitudinal arch onto
 *   the crown chord.
 * - Solves each transverse section as a rational quadratic conic (`humanNailSink`)
 *   matching the bed sagitta at both ends and smoothly blending the published
 *   crown radius (`proportions.radius`) at mid-plate via `4 t (1 - t)`.
 * - Fits linear axial twist along the plate by least squares so the rigid plate
 *   follows natural distal phalanx torsion without root breakout.
 * - Generates the nail-bed and free-edge step cubic B-spline reliefs using
 *   C2 quintic fold ramps (`humanNailStep`) over an elliptic proximal lunula
 *   arc of crown radius `proportions.lunula * W`.
 *
 * Provisional limitation: `solver.skinFitRmsMm`, `spread`, fold depth, and
 * lunula ratio depend on injected priors that remain single-specimen `Own` /
 * `ESTIMATE` approximations in current presets.
 */
export function buildHumanNail(
  name: string,
  bed: string,
  segment: IAutoMovieHumanNail.IFrame,
  skin: IAutoMovieHumanNail.ISkin,
  proportions: IAutoMovieHumanNail.IProportions,
  margin: number,
  spread: number,
  solver: IHumanNailSolverParams,
  grid?: IHumanNailSkinGrid,
): IAutoMovieHumanNail.INail {
  if (margin <= 0) throw new Error("nail: margin must be strictly positive");
  if (spread <= 0) throw new Error("nail: roll prior spread must be positive");
  if (
    proportions.width <= 0 ||
    proportions.aspect <= 0 ||
    proportions.thickness <= 0 ||
    proportions.fold <= 0 ||
    proportions.lunula <= 0 ||
    proportions.wrap <= 0
  )
    throw new Error("nail: all nail proportions must be strictly positive");
  if (proportions.radius !== null && proportions.radius <= 0)
    throw new Error("nail: crown radius ratio must be positive when supplied");
  if (solver.skinFitRmsMm <= 0)
    throw new Error("nail solver requires positive skinFitRmsMm");
  if (solver.netCellPerRampHalf <= 0)
    throw new Error("nail solver requires positive netCellPerRampHalf");
  if (solver.bedDepthOverFold < 0)
    throw new Error("nail solver requires non-negative bedDepthOverFold");
  if (solver.rampHalfOverFold <= 0)
    throw new Error("nail solver requires positive rampHalfOverFold");
  if (!Number.isInteger(solver.ringSamples) || solver.ringSamples < 36)
    throw new Error(
      "nail solver requires an integer ringSamples of at least 36",
    );
  if (
    !Number.isInteger(solver.bedFrameStations) ||
    solver.bedFrameStations < 3
  )
    throw new Error(
      "nail solver requires an integer bedFrameStations of at least 3",
    );

  const netScale: number = solver.netCellPerRampHalf;
  const underShare: number = solver.bedDepthOverFold;
  const rampShare: number = solver.rampHalfOverFold;
  const ringCount: number = solver.ringSamples;
  const bedStations: number = solver.bedFrameStations;
  const fitRmsMm: number = solver.skinFitRmsMm;

  // 1. Breadth across the distal joint and length to the tip in the segment frame.
  const first: IReader = createReader(skin, segment, ringCount, grid);
  const across: [number, number] = first.cut(0).extent;
  const breadth: number = across[1] - across[0];
  let width: number = proportions.width * breadth;
  let half: number = width / 2;
  const tip0: number = first.at(skin.tip, 0)[0];
  let fold0: number = tip0 - width / proportions.aspect;

  function mid({ extent: [a, b] }: ICut): number {
    return (a + b) / 2;
  }
  function dorsal(cut: ICut): number {
    return cut.find(mid(cut)).height;
  }
  if (fold0 <= 0)
    throw new Error(
      "nail: " +
        name +
        "'s proximal fold stands " +
        fold0.toFixed(2) +
        " mm from the last joint, behind it",
    );

  // 2. Align the rigid nail frame over the full bed length via Broyden-coupled
  // midline least squares and MAP roll estimation.
  let frame: IAutoMovieHumanNail.IFrame = segment;
  let roll: number = 0;
  const midway0: number = (fold0 + tip0) / 2;
  const bed0: number[] = Array.from(
    { length: bedStations },
    (_: unknown, k: number): number =>
      fold0 + (0.9 * (tip0 - fold0) * k) / (bedStations - 1),
  );
  let bedSum: number = 0;
  for (let k: number = 0; k < bedStations; ++k) bedSum += bed0[k]!;
  const meanBed: number = bedSum / bedStations;
  let varBed: number = 0;
  for (let k: number = 0; k < bedStations; ++k) {
    const dxBed: number = bed0[k]! - meanBed;
    varBed += dxBed * dxBed;
  }
  let passes: number = 0;
  const residuals: [number, number, number][] = [];
  let misfit: number = 0;
  let objective: number = 0;
  let conditioning: number = 0;
  const levelling: [number, number][] = [];

  function peakAtPositive(
    values: Float64Array,
    length: number,
    top: number,
  ): number {
    const before: number = values[top === 0 ? length - 1 : top - 1]!;
    const here: number = values[top]!;
    const after: number = values[top + 1 === length ? 0 : top + 1]!;
    const bend: number = before - 2 * here + after;
    return bend < 0 ? here - (after - before) ** 2 / (8 * bend) : here;
  }

  function peakAtNegative(
    values: Float64Array,
    length: number,
    top: number,
  ): number {
    const before: number = -values[top === 0 ? length - 1 : top - 1]!;
    const here: number = -values[top]!;
    const after: number = -values[top + 1 === length ? 0 : top + 1]!;
    const bend: number = before - 2 * here + after;
    return -(bend < 0 ? here - (after - before) ** 2 / (8 * bend) : here);
  }

  let crestUpper: number = -Infinity;
  let crestLower: number = -Infinity;

  function crestPairOnDemand(
    base: number,
    c: number,
    s: number,
    laterals: Float64Array,
    length: number,
    zHi: number,
    zLo: number,
  ): void {
    let bestHi: number = -Infinity;
    let bestLo: number = -Infinity;
    for (let k: number = 0; k < length; ++k) {
      const next: number = k + 1 === length ? 0 : k + 1;
      const pz: number = laterals[k]!;
      const qz: number = laterals[next]!;
      if (pz === qz) continue;
      const hitHi: boolean = (pz - zHi) * (qz - zHi) <= 0;
      const hitLo: boolean = (pz - zLo) * (qz - zLo) <= 0;
      if (!hitHi && !hitLo) continue;
      const denom: number = qz - pz;
      const ph: number = ringY[base + k]! * c + ringZ[base + k]! * s;
      const qh: number = ringY[base + next]! * c + ringZ[base + next]! * s;
      const dh: number = qh - ph;
      if (hitHi) {
        const candidateHi: number = ph + (dh * (zHi - pz)) / denom;
        if (candidateHi > bestHi) bestHi = candidateHi;
      }
      if (hitLo) {
        const candidateLo: number = ph + (dh * (zLo - pz)) / denom;
        if (candidateLo > bestLo) bestLo = candidateLo;
      }
    }
    crestUpper = bestHi;
    crestLower = bestLo;
  }

  const ringY: Float64Array = new Float64Array(bedStations * ringCount);
  const ringZ: Float64Array = new Float64Array(bedStations * ringCount);
  const turnedZ: Float64Array = new Float64Array(ringCount);
  const middles: Float64Array = new Float64Array(bedStations);

  function evaluateTurn(by: number): number {
    const c: number = Math.cos(by);
    const s: number = Math.sin(by);
    let firstSpanWidth: number = 0;
    let turnSum: number = 0;
    for (let k: number = 0; k < bedStations; ++k) {
      const base: number = k * ringCount;
      const tz0: number = ringZ[base]! * c - ringY[base]! * s;
      turnedZ[0] = tz0;
      let minIdx: number = 0;
      let maxIdx: number = 0;
      let minVal: number = tz0;
      let maxVal: number = tz0;
      for (let j: number = 1; j < ringCount; ++j) {
        const tz: number = ringZ[base + j]! * c - ringY[base + j]! * s;
        turnedZ[j] = tz;
        if (tz < minVal) {
          minVal = tz;
          minIdx = j;
        }
        if (tz > maxVal) {
          maxVal = tz;
          maxIdx = j;
        }
      }
      const lo: number = peakAtNegative(turnedZ, ringCount, minIdx);
      const hi: number = peakAtPositive(turnedZ, ringCount, maxIdx);
      const midVal: number = (lo + hi) / 2;
      const spanWidth: number = hi - lo;
      if (k === 0) firstSpanWidth = spanWidth;
      const e: number = Math.min(
        half * Math.min(1, spanWidth / firstSpanWidth),
        0.45 * spanWidth,
      );
      crestPairOnDemand(base, c, s, turnedZ, ringCount, midVal + e, midVal - e);
      turnSum += -Math.atan2(crestUpper - crestLower, 2 * e);
    }
    return turnSum / bedStations;
  }

  function evaluateLevelled(by: number): {
    readonly turn: number;
    readonly slope: number;
    readonly shift: number;
  } {
    const c: number = Math.cos(by);
    const s: number = Math.sin(by);
    let midSum: number = 0;
    let firstSpanWidth: number = 0;
    let turnSum: number = 0;
    for (let k: number = 0; k < bedStations; ++k) {
      const base: number = k * ringCount;
      const tz0: number = ringZ[base]! * c - ringY[base]! * s;
      turnedZ[0] = tz0;
      let minIdx: number = 0;
      let maxIdx: number = 0;
      let minVal: number = tz0;
      let maxVal: number = tz0;
      for (let j: number = 1; j < ringCount; ++j) {
        const tz: number = ringZ[base + j]! * c - ringY[base + j]! * s;
        turnedZ[j] = tz;
        if (tz < minVal) {
          minVal = tz;
          minIdx = j;
        }
        if (tz > maxVal) {
          maxVal = tz;
          maxIdx = j;
        }
      }
      const lo: number = peakAtNegative(turnedZ, ringCount, minIdx);
      const hi: number = peakAtPositive(turnedZ, ringCount, maxIdx);
      const midVal: number = (lo + hi) / 2;
      middles[k] = midVal;
      midSum += midVal;
      const spanWidth: number = hi - lo;
      if (k === 0) firstSpanWidth = spanWidth;
      const e: number = Math.min(
        half * Math.min(1, spanWidth / firstSpanWidth),
        0.45 * spanWidth,
      );
      crestPairOnDemand(base, c, s, turnedZ, ringCount, midVal + e, midVal - e);
      turnSum += -Math.atan2(crestUpper - crestLower, 2 * e);
    }
    const meanMid: number = midSum / bedStations;
    let covBedMid: number = 0;
    for (let k: number = 0; k < bedStations; ++k)
      covBedMid += (bed0[k]! - meanBed) * (middles[k]! - meanMid);
    const lean: number = covBedMid / varBed;
    return {
      turn: turnSum / bedStations,
      slope: lean,
      shift: meanMid - lean * meanBed,
    };
  }

  const bedLength: number = tip0 - fold0;
  let secant: number[][] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  let taken: { wanted: number[]; move: number[] } | null = null;
  let finalRollForLevelling: number = roll;
  const sampled: Float64Array = new Float64Array(49);
  for (
    let i: number = 0, last: number = Infinity;
    i < 24 && Math.abs(last) > 1e-7;
    ++i
  ) {
    passes = i + 1;
    finalRollForLevelling = roll;
    const cut: IReader =
      i === 0 ? first : createReader(skin, frame, ringCount, grid);
    for (let k: number = 0; k < bedStations; ++k) {
      cut.ringYZ(bed0[k]!, ringY, ringZ, k * ringCount);
    }

    const error: number = fitRmsMm / half;
    function cost(by: number): number {
      const turnVal: number = evaluateTurn(by);
      return (turnVal / error) ** 2 + ((roll + by) / spread) ** 2;
    }
    const from: number = -Math.PI / 2 - roll;
    const to: number = Math.PI / 2 - roll;
    for (let n: number = 0; n <= 48; ++n)
      sampled[n] = cost(from + ((to - from) * n) / 48);
    let fewest: number = Infinity;
    let angle: number = 0;
    for (let n: number = 0; n <= 48; ++n) {
      if (
        (n > 0 && sampled[n - 1]! < sampled[n]!) ||
        (n < 48 && sampled[n + 1]! < sampled[n]!)
      )
        continue;
      let shy: number = Math.max(from, from + ((to - from) * (n - 1)) / 48);
      let past: number = Math.min(to, from + ((to - from) * (n + 1)) / 48);
      let inner: number = past - (past - shy) * GOLDEN;
      let outer: number = shy + (past - shy) * GOLDEN;
      let fInner: number = cost(inner);
      let fOuter: number = cost(outer);
      for (let k: number = 0; k < 40; ++k) {
        if (fInner < fOuter) {
          past = outer;
          outer = inner;
          fOuter = fInner;
          inner = past - (past - shy) * GOLDEN;
          if (k + 1 < 40) fInner = cost(inner);
        } else {
          shy = inner;
          inner = outer;
          fInner = fOuter;
          outer = shy + (past - shy) * GOLDEN;
          if (k + 1 < 40) fOuter = cost(outer);
        }
      }
      const midAngle: number = (shy + past) / 2;
      const found: number = cost(midAngle);
      if (found < fewest) {
        fewest = found;
        angle = midAngle;
      }
    }
    conditioning =
      (evaluateTurn(angle - 0.05) - evaluateTurn(angle + 0.05)) / 0.1;
    const atAngle: {
      readonly turn: number;
      readonly slope: number;
      readonly shift: number;
    } = evaluateLevelled(angle);
    misfit = atAngle.turn;
    objective = fewest;
    const slope: number = atAngle.slope;
    const shift: number = atAngle.shift;
    residuals.push([angle, slope, shift]);
    last = Math.abs(angle) + Math.abs(slope) + Math.abs(shift);

    const wanted: number[] = [angle, slope, shift / bedLength];
    const earlier: { wanted: number[]; move: number[] } | null = taken;
    if (earlier !== null) {
      const square: number = earlier.move.reduce(
        (sum: number, x: number): number => sum + x * x,
        0,
      );
      if (square > 0)
        secant = secant.map((row: number[], a: number): number[] => {
          const miss: number =
            earlier.wanted[a]! -
            wanted[a]! -
            row.reduce(
              (sum: number, x: number, b: number): number =>
                sum + x * earlier.move[b]!,
              0,
            );
          return row.map(
            (x: number, b: number): number =>
              x + (miss * earlier.move[b]!) / square,
          );
        });
    }
    let move: number[] | null = solveLinear3(secant, wanted);
    if (
      move === null ||
      !(
        Math.hypot(move[0]!, move[1]!, move[2]!) <=
        8 * Math.hypot(wanted[0]!, wanted[1]!, wanted[2]!)
      )
    ) {
      secant = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ];
      move = wanted;
    }
    taken = { wanted, move };
    roll += move[0]!;
    const levelDorsal: AutoMovieVector3Tuple = unit(
      mix(frame.dorsal, Math.cos(move[0]!), cut.lateral, Math.sin(move[0]!)),
    );
    const sideways: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
      frame.distal,
      levelDorsal,
    );
    const distal: AutoMovieVector3Tuple = unit(
      mix(frame.distal, 1, sideways, move[1]!),
    );
    const shifted: AutoMovieVector3Tuple = mix(
      frame.origin,
      1,
      sideways,
      move[2]! * bedLength,
    );
    frame = {
      origin: mix(
        shifted,
        1,
        distal,
        AutoMovieCoreSolidVector.dot(
          AutoMovieCoreSolidVector.sub(segment.origin, shifted),
          distal,
        ),
      ),
      distal,
      dorsal: levelDorsal,
    };
  }

  if (passes > 0) {
    for (let n: number = 0; n < 25; ++n) {
      const target: number = -Math.PI / 2 + (n * Math.PI) / 24;
      levelling.push([target, evaluateTurn(target - finalRollForLevelling)]);
    }
  }

  // 3. Enforce dorsal wrap bound and solve longitudinal taut-envelope pitch.
  const rolled: IReader = createReader(skin, frame, ringCount, grid);
  const originalFold: number = fold0;
  const foldBeforeWidth: ICut = rolled.cut(originalFold);
  const middleBeforeWidth: ICut = rolled.cut(midway0);
  const atFold: [number, number] = foldBeforeWidth.extent;
  const atMiddle: [number, number] = middleBeforeWidth.extent;
  const levels: number[] = middleBeforeWidth.ring.map(
    (p: AutoMovieVector3Tuple): number => p[1],
  );
  const tall: number = Math.max(...levels) - Math.min(...levels);
  const centre: number = mid(middleBeforeWidth);
  const crownHeight: number = middleBeforeWidth.find(centre).height;
  function fall(e: number): number {
    return (
      crownHeight -
      (middleBeforeWidth.find(centre + e).height +
        middleBeforeWidth.find(centre - e).height) /
        2
    );
  }
  const asked: number = Math.min(
    half * Math.min(1, (atMiddle[1] - atMiddle[0]) / (atFold[1] - atFold[0])),
    0.49 * (atMiddle[1] - atMiddle[0]),
  );
  let kept: number = asked;
  if (fall(asked) > proportions.wrap * tall)
    for (
      let [a, b, i]: [number, number, number] = [0, asked, 0];
      i < 40;
      ++i
    ) {
      kept = (a + b) / 2;
      if (fall(kept) > proportions.wrap * tall) b = kept;
      else a = kept;
    }
  const narrowed: number =
    kept /
    (half *
      Math.min(1, (atMiddle[1] - atMiddle[0]) / (atFold[1] - atFold[0])));
  width *= narrowed;
  half *= narrowed;
  fold0 = tip0 - width / proportions.aspect;
  const rolledFold: ICut =
    fold0 === originalFold ? foldBeforeWidth : rolled.cut(fold0);
  const foldPoint: { station: number; phase: number; height: number } =
    rolledFold.find(mid(rolledFold));
  const foldHeight: number = foldPoint.height;
  const end: number = rolled.at(skin.tip, 0)[0];
  let rise: number = -Infinity;
  for (let x: number = fold0 + 0.5; x < end - 0.25; x += 0.25)
    rise = Math.max(rise, (rolled.dorsalHeight(x) - foldHeight) / (x - fold0));

  const last: number = end - 3 * netScale * rampShare * proportions.fold;
  if (last > fold0 + 1)
    rise = Math.max(
      rise,
      (rolled.dorsalHeight(last) +
        underShare * proportions.fold -
        (foldHeight - proportions.fold)) /
        (last - fold0),
    );
  const pitch: number = Math.atan(rise);
  const lateral: AutoMovieVector3Tuple = rolled.lateral;
  const distal: AutoMovieVector3Tuple = unit(
    mix(frame.distal, Math.cos(pitch), frame.dorsal, Math.sin(pitch)),
  );
  const pitchedDorsal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    lateral,
    distal,
  );
  const unchangedPitchFrame: boolean =
    distal[0] === frame.distal[0] &&
    distal[1] === frame.distal[1] &&
    distal[2] === frame.distal[2] &&
    pitchedDorsal[0] === frame.dorsal[0] &&
    pitchedDorsal[1] === frame.dorsal[1] &&
    pitchedDorsal[2] === frame.dorsal[2];
  frame = {
    origin: frame.origin,
    distal,
    dorsal: pitchedDorsal,
  };
  const read: IReader = unchangedPitchFrame
    ? rolled
    : createReader(skin, frame, ringCount, grid);

  const foldLocal: AutoMovieVector3Tuple = read.at(
    foldPoint.station,
    foldPoint.phase,
  );
  const fold: number = foldLocal[0];
  const crown: number = foldLocal[1] - proportions.fold;
  const tip: number = read.at(skin.tip, 0)[0];
  function height(x: number): number {
    return read.dorsalHeight(x);
  }

  // 4. Locate the distal free edge where the crown clears the skin by one thickness.
  function proudHeight(dorsalY: number): number {
    return crown - dorsalY - proportions.thickness;
  }
  let high: number = tip - 1e-3;
  let low: number = high;
  let probe: {
    readonly least: number;
    readonly greatest: number;
    readonly height: number;
  } = read.dorsalExtent(low);
  const tipGap: number = proudHeight(probe.height);
  if (tipGap < 0)
    throw new Error(
      "nail: " +
        name +
        "'s plate never stands a thickness over the skin before the tip",
    );

  const sides: [number, number, number][] = [];
  function spansPlate(row: [number, number, number] | undefined): boolean {
    return row !== undefined && row[1] <= -half && row[2] >= half;
  }
  for (let gap: number = tipGap; low > fold; gap = proudHeight(probe.height)) {
    if (!spansPlate(sides.at(-1)))
      sides.push([low, probe.least, probe.greatest]);
    if (gap < 0) break;
    high = low;
    low -= 0.1;
    if (low <= fold) break;
    probe = read.dorsalExtent(low);
  }
  low = Math.max(low, fold);
  for (let i: number = 0; i < 48; ++i) {
    const middle: number = (low + high) / 2;
    if (middle === low || middle === high) break;
    if (proudHeight(read.dorsalHeight(middle)) < 0) low = middle;
    else high = middle;
  }
  const free: number = (low + high) / 2;
  const edge: number = free - proportions.thickness;
  if (edge <= fold)
    throw new Error("nail: " + name + "'s plate is shorter than it is thick");

  const archCount: number = Math.max(
    2,
    Math.ceil((free - fold) / (netScale * rampShare * proportions.fold)) + 1,
  );
  const foldCut: ICut = read.cut(fold);
  const [backAtFold, backAtFree]: [number, number] = [
    dorsal(foldCut),
    height(free),
  ];
  const arch: [number, number][] = Array.from(
    { length: archCount },
    (_: unknown, k: number): [number, number] => {
      const x: number = fold + ((free - fold) * k) / (archCount - 1);
      return [
        x,
        k === 0 || k === archCount - 1
          ? 0
          : height(x) -
            (backAtFold + ((backAtFree - backAtFold) * k) / (archCount - 1)),
      ];
    },
  );
  const archStep: number = (free - fold) / (archCount - 1);
  const archMaxIndex: number = archCount - 2;
  function lifted(x: number): number {
    if (x <= fold || x >= free) return 0;
    let idx: number = Math.floor((x - fold) / archStep);
    if (idx < 0) idx = 0;
    else if (idx > archMaxIndex) idx = archMaxIndex;
    while (idx < archMaxIndex && x >= arch[idx + 1]![0]) idx += 1;
    while (idx > 0 && x < arch[idx]![0]) idx -= 1;
    const a: [number, number] = arch[idx]!;
    const b: [number, number] = arch[idx + 1]!;
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }

  // 5. Build plate transverse conic sections and linear axial twist.
  const root: number = Math.max(
    fold - 2 * rampShare * proportions.fold,
    read.at(skin.first, foldPoint.phase)[0] + 1,
  );
  const count: number = Math.ceil(edge - root) + 1;
  const stations: number[] = Array.from(
    { length: count },
    (_: unknown, i: number): number =>
      root + ((edge - root) * i) / (count - 1),
  );
  function reach({ extent: [a, b] }: ICut): number {
    return (b - a) / 2;
  }
  const reachAtFold: number = reach(foldCut);
  function edgeAt(c: ICut): number {
    return half * Math.min(1, reach(c) / reachAtFold);
  }

  const gauged: number = (proportions.radius ?? 0) * width;
  const ownArc: number =
    proportions.radius === null ? 0 : gauge(read.cut((fold + free) / 2));
  function gauge(c: ICut): number {
    const e: number = edgeAt(c);
    const middle: number = mid(c);
    const arc: number =
      dorsal(c) - (c.find(middle + e).height + c.find(middle - e).height) / 2;
    return gauged - Math.sqrt(gauged * gauged - e ** 2) - arc;
  }

  function buildSection(x: number): {
    shape: ISection;
    middle: number;
    height: number;
  } {
    const c: ICut = read.cut(x);
    const e: number = edgeAt(c);
    const middle: number = mid(c);
    const [up, down]: [number, number] = [
      c.find(middle + e).height,
      c.find(middle - e).height,
    ];
    const turn: number = -Math.atan2(up - down, 2 * e);
    const share: number = Math.max(0, Math.min(1, (x - fold) / (free - fold)));
    const h: number = c.find(middle).height;
    const sagitta: number = Math.max(
      (e * e) / (2000 * width),
      h - (up + down) / 2 + 4 * share * (1 - share) * ownArc,
    );
    const arcRadius: number = (e * e + sagitta * sagitta) / (2 * sagitta);
    const under: number = (up + down) / 2 - (crown + lifted(x) - sagitta);
    const side: number = e * (1 + margin / half);
    const w: number = solveConicWeight(side, arcRadius, e, sagitta);
    const shape: ISection = {
      edge: e,
      side,
      drop: (2 * w * w * side * side) / arcRadius,
      weight: w,
      sagitta,
      turn,
      under,
      reach: reach(c),
    };
    return { shape, middle, height: h };
  }

  const samples: {
    shape: ISection;
    middle: number;
    height: number;
  }[] = stations.map(buildSection);
  const loose: ISection[] = samples.map(({ shape }): ISection => shape);
  const [meanX, meanTurn]: [number, number] = [
    stations.reduce((sum: number, x: number): number => sum + x, 0) / count,
    loose.reduce((sum: number, s: ISection): number => sum + s.turn, 0) /
      count,
  ];
  const rate: number =
    stations.reduce(
      (sum: number, x: number, i: number): number =>
        sum + (x - meanX) * (loose[i]!.turn - meanTurn),
      0,
    ) /
    stations.reduce(
      (sum: number, x: number): number => sum + (x - meanX) ** 2,
      0,
    );
  const sections: ISection[] = loose.map(
    (s: ISection, i: number): ISection => ({
      ...s,
      turn: meanTurn + rate * (stations[i]! - meanX),
    }),
  );
  const shallow: number = Math.min(
    ...sections.map((s: ISection): number => s.drop),
  );
  const below: number = shallow + proportions.thickness / 2;

  function pole(length: number): number {
    return crown - below - height(Math.min(tip - 1e-3, edge + length));
  }
  let cap: number = proportions.thickness;
  for (let gap: number = pole(cap); gap >= 0; gap = pole(cap)) {
    if (cap <= proportions.thickness / 64)
      throw new Error(
        "nail: " +
          name +
          "'s plate would end " +
          gap.toFixed(2) +
          " mm out of the skin",
      );
    cap /= 2;
  }
  function world(x: number, y: number): AutoMovieVector3Tuple {
    return [0, 1, 2].map(
      (k: number): number =>
        frame.origin[k]! + frame.distal[k]! * x + frame.dorsal[k]! * y,
    ) as AutoMovieVector3Tuple;
  }

  const plate: IAutoMovieHumanConicLoft.IFamily = {
    name,
    centres: [world(root, crown - below), world(edge, crown - below)],
    halves: [],
    up: frame.dorsal,
    layout: humanConicSectionBilateral(0),
    knots: stations.map((x: number): number => x - root),
    values: [
      sections.map((): number => below),
      sections.map((s: ISection): number => below - s.drop),
      sections.map((s: ISection): number => s.side),
      sections.map(
        (s: ISection): number => below - s.drop - proportions.thickness,
      ),
      sections.map((s: ISection): number => s.weight / (1 + s.weight)),
      sections.map((): number => ELLIPSE),
    ],
    tips: [
      { from: 0, tip: -proportions.thickness, covered: true },
      {
        from: stations[count - 1]! - root,
        tip: stations[count - 1]! - root + cap,
      },
    ],
    roll: {
      knots: stations.map((x: number): number => x - root),
      values: sections.map((s: ISection): number => -s.turn),
    },
    pitch: netScale * rampShare * proportions.fold,
  };

  // 6. Construct nail-bed and close-up free-edge step relief nets.
  const ramp: number = rampShare * proportions.fold;
  const sectionMaxIndex: number = sections.length - 2;
  let lastSectionIndex: number = 0;
  let curEdge: number = 0;
  let curSide: number = 0;
  let curDrop: number = 0;
  let curWeight: number = 0;
  let curTurn: number = 0;
  let curReach: number = 0;

  function interpolateSection(x: number): void {
    let lo: number = lastSectionIndex;
    if (x < stations[lo]!) {
      if (lo > 0 && x >= stations[lo - 1]!) {
        lo -= 1;
      } else {
        let hi: number = lo;
        lo = 0;
        while (hi - lo > 1) {
          const midIndex: number = (lo + hi) >> 1;
          if (x >= stations[midIndex]!) lo = midIndex;
          else hi = midIndex;
        }
      }
    } else if (lo < sectionMaxIndex && x >= stations[lo + 1]!) {
      if (lo + 1 === sectionMaxIndex || x < stations[lo + 2]!) {
        lo += 1;
      } else {
        let hi: number = sections.length - 1;
        while (hi - lo > 1) {
          const midIndex: number = (lo + hi) >> 1;
          if (x >= stations[midIndex]!) lo = midIndex;
          else hi = midIndex;
        }
      }
    }
    lastSectionIndex = lo;
    const a: ISection = sections[lo]!;
    const b: ISection = sections[lo + 1]!;
    const rawT: number =
      (x - stations[lo]!) / (stations[lo + 1]! - stations[lo]!);
    const t: number = rawT < 0 ? 0 : rawT > 1 ? 1 : rawT;
    curEdge = a.edge + (b.edge - a.edge) * t;
    curSide = a.side + (b.side - a.side) * t;
    curDrop = a.drop + (b.drop - a.drop) * t;
    curWeight = a.weight + (b.weight - a.weight) * t;
    curTurn = a.turn + (b.turn - a.turn) * t;
    curReach = a.reach + (b.reach - a.reach) * t;
  }

  function faceAtCurrentSection(x: number, z: number): number {
    const side: number = curSide;
    const drop: number = curDrop;
    const weight: number = curWeight;
    const sinTurn: number = Math.sin(curTurn);
    const cosTurn: number = Math.cos(curTurn);
    let v: number = z;
    if (sinTurn !== 0) {
      for (let i: number = 0; i < 6; ++i) {
        const absV: number = v < 0 ? -v : v;
        const overV: number =
          below -
          humanNailSinkClosedForm(
            side,
            drop,
            weight,
            absV < side ? absV : side,
          );
        const nextV: number = (z - overV * sinTurn) / cosTurn;
        const deltaV: number = nextV - v;
        v = nextV;
        if (deltaV <= 1e-13 && deltaV >= -1e-13) break;
      }
    }
    const absFinal: number = v < 0 ? -v : v;
    const overFinal: number =
      below -
      humanNailSinkClosedForm(
        side,
        drop,
        weight,
        absFinal < side ? absFinal : side,
      );
    return crown + lifted(x) - below + overFinal * cosTurn - v * sinTurn;
  }

  const frontCount: number = 2 * Math.ceil(half / (netScale * ramp)) + 1;
  const lastSide: [number, number, number] | undefined = sides.at(-1);
  for (
    let x: number = lastSide === undefined ? tip - 1e-3 : lastSide[0] - 0.1;
    x > fold && !spansPlate(sides.at(-1));
    x -= 0.1
  )
    sides.push([x, ...read.extent(x)]);
  function past(row: [number, number, number], z: number): number {
    return z >= 0 ? row[2] - z : z - row[1];
  }
  const front: [number, number][] = Array.from(
    { length: frontCount },
    (_: unknown, k: number): [number, number] => {
      const z: number = -half + (2 * half * k) / (frontCount - 1);
      const found: number = sides.findIndex(
        (row: [number, number, number]): boolean => past(row, z) >= 0,
      );
      if (found < 0) return [z, sides[sides.length - 1]![0] - (tip - free)];
      if (found === 0) return [z, sides[0]![0] - (tip - free)];
      const [here, before]: [number, number] = [
        past(sides[found]!, z),
        past(sides[found - 1]!, z),
      ];
      return [
        z,
        sides[found]![0] + (0.1 * here) / (here - before) - (tip - free),
      ];
    },
  );
  const frontStep: number = (2 * half) / (frontCount - 1);
  const frontMaxIndex: number = frontCount - 2;
  function frontAt(z: number): number {
    let idx: number = Math.floor((z + half) / frontStep);
    if (idx < 0) idx = 0;
    else if (idx > frontMaxIndex) idx = frontMaxIndex;
    while (idx < frontMaxIndex && z >= front[idx + 1]![0]) idx += 1;
    while (idx > 0 && z < front[idx]![0]) idx -= 1;
    const a: [number, number] = front[idx]!;
    const b: [number, number] = front[idx + 1]!;
    return (
      a[1] +
      (b[1] - a[1]) * Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0])))
    );
  }
  const frontLeast: number = Math.min(
    ...front.map((row: [number, number]): number => row[1]),
  );
  const frontMost: number = Math.max(
    ...front.map((row: [number, number]): number => row[1]),
  );

  const deep: number = half / (2 * proportions.lunula);
  const bend: number = fold + deep;
  interpolateSection(bend);
  const wide: number = curEdge;
  const beside: number = Math.max(proportions.thickness, curReach - curEdge);
  function lowering(x: number, y: number, z: number, sharp: boolean): number {
    interpolateSection(x);
    const absZ: number = z < 0 ? -z : z;
    const roomVal: number = Math.max(proportions.thickness, curReach - curEdge);
    let share: number = humanNailStep(1 + (curEdge - absZ) / roomVal);
    let limit: number = curEdge;
    if (x < bend) {
      const along: number = bend - x;
      const inner: number = Math.hypot(along / deep, absZ / wide);
      const outer: number = Math.hypot(
        along / (deep + 2 * ramp),
        absZ / (wide + beside),
      );
      share =
        inner <= 1
          ? 1
          : outer >= 1
            ? 0
            : humanNailStep((1 / outer - 1) / (1 / outer - 1 / inner));
      limit = along >= deep ? 0 : wide * Math.sqrt(1 - (along / deep) ** 2);
    }
    const left: number = frontAt(z) - x;
    const slope: number = humanNailStep(left / (2 * ramp));
    const factor: number =
      share *
      (sharp ? humanNailStep(left / proportions.thickness) - slope : slope);
    if (factor === 0) return 0;
    const clampedZ: number = z < -limit ? -limit : z > limit ? limit : z;
    const over: number =
      y -
      (faceAtCurrentSection(x, clampedZ) - underShare * proportions.fold);
    return factor * over;
  }

  const cell: number = netScale * ramp;
  const reachOut: number = 2 * ramp + 3 * cell;
  const midway: number = (fold + edge) / 2;
  interpolateSection(midway);
  const midwayEdge: number = curEdge;
  const walled: number =
    midwayEdge + Math.max(proportions.thickness, curReach - midwayEdge);
  const windowCut: ICut = read.cut(midway);
  const around: AutoMovieVector3Tuple[] = windowCut.ring;
  const around0: number = windowCut.find(mid(windowCut)).phase;
  const start: number =
    Math.round((around0 / (2 * Math.PI)) * ringCount) % ringCount;
  function walk(direction: 1 | -1): { steps: number; length: number } {
    let [length, extra, steps]: [number, number, number] = [0, 0, 0];
    let reached: boolean = false;
    while (extra < 3 * cell && steps < ringCount / 2) {
      const p: AutoMovieVector3Tuple =
        around[
          (((start + direction * steps) % ringCount) + ringCount) % ringCount
        ]!;
      const q: AutoMovieVector3Tuple =
        around[
          (((start + direction * (steps + 1)) % ringCount) + ringCount) %
            ringCount
        ]!;
      const piece: number = Math.hypot(q[1] - p[1], q[2] - p[2]);
      if (
        Math.abs(q[2]) >= walled ||
        (Math.abs(p[2]) > half / 2 && Math.abs(q[2]) < Math.abs(p[2]))
      )
        reached = true;
      length += piece;
      if (reached) extra += piece;
      steps += 1;
    }
    return { steps, length };
  }
  const [down, up]: [
    { steps: number; length: number },
    { steps: number; length: number },
  ] = [walk(-1), walk(1)];
  const opening: number = (2 * Math.PI * (start - down.steps)) / ringCount;
  const span: number = (2 * Math.PI * (down.steps + up.steps)) / ringCount;
  const girth: number = down.length + up.length;
  const columns: number = Math.max(7, Math.ceil(girth / cell) + 3);
  const phases: [number, number] = [
    opening < 0 ? opening + 2 * Math.PI : opening,
    0,
  ];
  function windowed(from: number, to: number): [number, number] {
    let [least, greatest]: [number, number] = [Infinity, -Infinity];
    for (let j: number = 0; j < columns; ++j) {
      const phase: number = phases[0] + (span * (j - 1)) / (columns - 3);
      least = Math.min(least, read.station(from, phase));
      greatest = Math.max(greatest, read.station(Math.min(tip, to), phase));
    }
    return [least, Math.min(skin.tip - 1e-6, greatest)];
  }
  const net: { stations: [number, number]; phases: [number, number] } = {
    stations: windowed(fold - reachOut, frontMost + reachOut),
    phases,
  };
  const rows: number = Math.max(
    7,
    Math.ceil((net.stations[1] - net.stations[0]) / cell) + 3,
  );
  let clipped: number = 0;
  let clippedAt: [number, number] = [0, 0];
  let clippedIn: [number, number, number, number, number] = [0, 0, 0, 0, 0];

  const fillPhases: Float64Array = new Float64Array(columns);
  for (let j: number = 0; j < columns; ++j)
    fillPhases[j] = net.phases[0] + (span * (j - 1)) / (columns - 3);
  const fillX: Float64Array = new Float64Array(columns);
  const fillY: Float64Array = new Float64Array(columns);
  const fillZ: Float64Array = new Float64Array(columns);

  function fill(
    rowCount: number,
    from: number,
    to: number,
    sharp: boolean,
  ): number[] {
    const out: number[] = new Array<number>(rowCount * columns);
    let outOffset: number = 0;
    for (let i: number = 0; i < rowCount; ++i) {
      const s: number = Math.max(
        skin.first,
        Math.min(skin.tip, from + ((to - from) * (i - 1)) / (rowCount - 3)),
      );
      read.sampleStationRow(s, fillPhases, fillX, fillY, fillZ);
      let least: number = 0;
      let greatest: number = 0;
      for (let j: number = 1; j < columns; ++j) {
        const zj: number = fillZ[j]!;
        if (zj < fillZ[least]!) least = j;
        if (zj > fillZ[greatest]!) greatest = j;
      }
      const loCol: number = least < greatest ? least : greatest;
      const hiCol: number = least > greatest ? least : greatest;
      const outerRow: boolean = i < 3 || i >= rowCount - 3;
      for (let j: number = 0; j < columns; ++j) {
        const px: number = fillX[j]!;
        const pz: number = fillZ[j]!;
        const d: number =
          j < loCol || j > hiCol
            ? 0
            : lowering(px, fillY[j]!, pz, sharp);
        const outer: boolean = outerRow || j < 3 || j >= columns - 3;
        if (outer && Math.abs(d) > clipped) {
          clipped = Math.abs(d);
          clippedAt = [px, pz];
          clippedIn = [sharp ? 1 : 0, i, j, rowCount, columns];
        }
        out[outOffset] = outer || d === 0 ? 0 : -d;
        outOffset += 1;
      }
    }
    return out;
  }

  const heights: number[] = fill(rows, net.stations[0], net.stations[1], false);
  const fine: number = proportions.thickness / 4;
  const band: [number, number] = windowed(
    frontLeast - 2 * ramp - 3 * fine,
    frontMost + 3 * fine,
  );
  const lines: number = Math.max(7, Math.ceil((band[1] - band[0]) / fine) + 3);
  const steps: number[] = fill(lines, band[0], band[1], true);
  const visible: ISection[] = sections.filter(
    (_: unknown, i: number): boolean => stations[i]! >= fold,
  );
  const radii: number[] = visible.map(
    (s: ISection): number =>
      (2 * s.weight * s.weight * s.side * s.side) / s.drop,
  );
  const sagittas: number[] = visible.map((s: ISection): number => s.sagitta);

  return {
    plate,
    bed: {
      name: bed,
      stations: { start: net.stations[0], end: net.stations[1] },
      phases: { start: net.phases[0], end: net.phases[0] + span },
      axis: frame.dorsal,
      rows,
      columns,
      heights,
    },
    strip: {
      name: bed + ".edge",
      stations: { start: band[0], end: band[1] },
      phases: { start: net.phases[0], end: net.phases[0] + span },
      axis: frame.dorsal,
      rows: lines,
      columns,
      heights: steps,
    },
    frame,
    plan: {
      span: [fold, free],
      bend: [bend, deep, wide],
      front,
      edges: stations.map((x: number, i: number): [number, number] => [
        x,
        sections[i]!.edge,
      ]),
      floor:
        crown -
        Math.max(...sections.map((s: ISection): number => s.drop)) -
        proportions.thickness,
    },
    profile: stations.map(
      (
        x: number,
        i: number,
      ): {
        along: number;
        middle: number;
        height: number;
        edge: number;
        turn: number;
      } => ({
        along: x,
        middle: samples[i]!.middle,
        height: samples[i]!.height,
        edge: loose[i]!.edge,
        turn: loose[i]!.turn,
      }),
    ),
    outline: {
      centre: [read.station(midway, around0), around0],
      semi: [
        (read.station(edge, around0) - read.station(fold, around0)) / 2,
        Math.abs(
          Math.asin(
            Math.sin(
              windowCut.find(mid(windowCut) + midwayEdge).phase - around0,
            ),
          ),
        ),
      ],
    },
    readings: {
      breadth,
      tip: tip0,
      width,
      narrowed,
      roll,
      pitch,
      span: [fold, free],
      under: [
        Math.min(...visible.map((s: ISection): number => s.under)),
        Math.max(...visible.map((s: ISection): number => s.under)),
      ],
      radius: [Math.min(...radii), Math.max(...radii)],
      sagitta: [Math.min(...sagittas), Math.max(...sagittas)],
      clipped,
      clippedAt,
      clippedIn,
      passes,
      residuals,
      misfit,
      objective,
      conditioning,
      levelling,
    },
  };
}

function mix(
  a: AutoMovieVector3Tuple,
  p: number,
  b: AutoMovieVector3Tuple,
  q: number,
): AutoMovieVector3Tuple {
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}

/** One transverse cross-section of the nail plate in its crown-centred chart. */
interface ISection {
  /** Plate edge offset from the median line, mm. */
  edge: number;
  /** Plate side extreme offset from the median line, mm. */
  side: number;
  /** Vertical drop of the side extreme below the crown, mm. */
  drop: number;
  /** Rational quadratic middle weight `w` of the upper face conic. */
  weight: number;
  /** Vertical drop of the plate edge below the crown (sagitta), mm. */
  sagitta: number;
  /** Axial twist angle of this section about the plate path, rad. */
  turn: number;
  /** Signed recession of the plate edge under the mean skin edge height, mm. */
  under: number;
  /** Half breadth of the digit skin at this station, mm. */
  reach: number;
}

/** Solve a 3x3 linear system by Cramer's rule; returns null if singular. */
function solveLinear3(
  matrix: readonly number[][],
  vector: readonly number[],
): number[] | null {
  function det(m: readonly number[][]): number {
    return (
      m[0]![0]! * (m[1]![1]! * m[2]![2]! - m[1]![2]! * m[2]![1]!) -
      m[0]![1]! * (m[1]![0]! * m[2]![2]! - m[1]![2]! * m[2]![0]!) +
      m[0]![2]! * (m[1]![0]! * m[2]![1]! - m[1]![1]! * m[2]![0]!)
    );
  }
  const whole: number = det(matrix);
  if (whole === 0) return null;
  return [0, 1, 2].map(
    (k: number): number =>
      det(
        matrix.map((row: number[], a: number): number[] =>
          row.map((x: number, b: number): number =>
            b === k ? vector[a]! : x,
          ),
        ),
      ) / whole,
  );
}

/**
 * Solve the rational quadratic middle weight `w` for an upper face conic
 * turning on crown radius `radius` and passing through `(edge, sagitta)`.
 */
function solveConicWeight(
  side: number,
  radius: number,
  edge: number,
  sagitta: number,
): number {
  function miss(w: number): number {
    return (
      humanNailSinkClosedForm(side, (2 * w * w * side * side) / radius, w, edge) -
      sagitta
    );
  }
  let [a, b]: [number, number] = [0.03 / 0.97, 0.85 / 0.15];
  if (miss(a) * miss(b) > 0) return Math.SQRT1_2;
  const rising: boolean = miss(b) > 0;
  for (let i: number = 0; i < 48; ++i) {
    const w: number = (a + b) / 2;
    if (miss(w) > 0 === rising) b = w;
    else a = w;
  }
  return (a + b) / 2;
}

interface IReader {
  lateral: AutoMovieVector3Tuple;
  at: (station: number, phase: number) => AutoMovieVector3Tuple;
  station: (x: number, phase: number) => number;
  ring: (x: number) => AutoMovieVector3Tuple[];
  ringYZ: (
    x: number,
    outY: Float64Array,
    outZ: Float64Array,
    offset: number,
  ) => void;
  extent: (x: number) => [number, number];
  dorsalHeight: (x: number) => number;
  dorsalExtent: (x: number) => {
    readonly least: number;
    readonly greatest: number;
    readonly height: number;
  };
  sampleStationRow: (
    stationValue: number,
    phases: Float64Array,
    outX: Float64Array,
    outY: Float64Array,
    outZ: Float64Array,
  ) => void;
  cut: (x: number) => ICut;
}

interface ICut {
  ring: AutoMovieVector3Tuple[];
  extent: [number, number];
  find: (z: number) => { station: number; phase: number; height: number };
}

function createReader(
  skin: IAutoMovieHumanNail.ISkin,
  frame: IAutoMovieHumanNail.IFrame,
  ringCount: number,
  grid?: IHumanNailSkinGrid,
): IReader {
  const lateral: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    frame.distal,
    frame.dorsal,
  );
  const ox: number = frame.origin[0];
  const oy: number = frame.origin[1];
  const oz: number = frame.origin[2];
  const dx: number = frame.distal[0];
  const dy: number = frame.distal[1];
  const dz: number = frame.distal[2];
  const ux: number = frame.dorsal[0];
  const uy: number = frame.dorsal[1];
  const uz: number = frame.dorsal[2];
  const lx: number = lateral[0];
  const ly: number = lateral[1];
  const lz: number = lateral[2];
  const twoPi: number = 2 * Math.PI;
  const usableGrid: IHumanNailSkinGrid | undefined = isUsableHumanNailSkinGrid(
    grid,
    skin,
  )
    ? grid
    : undefined;

  // Lazy column-major local projection cache: each touched grid column is
  // projected from world space into (x, y, z) at most once per reader, with
  // exact global monotonicity recorded so binary search runs only on proven
  // monotone convex combinations and non-monotone columns fall back cleanly.
  const gNet: Float64Array | null = usableGrid !== undefined ? usableGrid.net : null;
  const gRows: number = usableGrid !== undefined ? usableGrid.rows : 0;
  const gPhases: number = usableGrid !== undefined ? usableGrid.phaseSamples : 0;
  const gFirst: number = usableGrid !== undefined ? usableGrid.first : 0;
  const gPitch: number = usableGrid !== undefined ? usableGrid.pitch : 1;
  const colReady: Uint8Array | null =
    usableGrid !== undefined ? new Uint8Array(gPhases) : null;
  const colMonotone: Uint8Array | null =
    usableGrid !== undefined ? new Uint8Array(gPhases) : null;
  const colHint: Int32Array | null =
    usableGrid !== undefined ? new Int32Array(gPhases) : null;
  const colX: Float64Array | null =
    usableGrid !== undefined ? new Float64Array(gPhases * gRows) : null;
  const colY: Float64Array | null =
    usableGrid !== undefined ? new Float64Array(gPhases * gRows) : null;
  const colZ: Float64Array | null =
    usableGrid !== undefined ? new Float64Array(gPhases * gRows) : null;

  let ringPlanJ: Uint32Array | null = null;
  let ringPlanJNext: Uint32Array | null = null;
  let ringPlanT: Float64Array | null = null;

  function ensureRingPlan(): void {
    if (ringPlanJ !== null || usableGrid === undefined) return;
    ringPlanJ = new Uint32Array(ringCount);
    ringPlanJNext = new Uint32Array(ringCount);
    ringPlanT = new Float64Array(ringCount);
    for (let k: number = 0; k < ringCount; ++k) {
      const numer: number = k * gPhases;
      if (numer % ringCount === 0) {
        const j: number = (numer / ringCount) % gPhases;
        ringPlanJ[k] = j;
        ringPlanJNext[k] = j + 1 === gPhases ? 0 : j + 1;
        ringPlanT[k] = 0;
      } else {
        decodePhase((twoPi * k) / ringCount);
        ringPlanJ[k] = phaseJ;
        ringPlanJNext[k] = phaseJNext;
        ringPlanT[k] = phaseT;
      }
    }
  }

  function ensureColumn(j: number): void {
    if (colReady![j] === 1) return;
    const base: number = j * gRows;
    const net: Float64Array = gNet!;
    const cx: Float64Array = colX!;
    const cy: Float64Array = colY!;
    const cz: Float64Array = colZ!;
    let mono: number = 1;
    let prevX: number = -Infinity;
    for (let r: number = 0; r < gRows; ++r) {
      const off: number = (r * gPhases + j) * 3;
      const px: number = net[off]! - ox;
      const py: number = net[off + 1]! - oy;
      const pz: number = net[off + 2]! - oz;
      const vx: number = px * dx + py * dy + pz * dz;
      cx[base + r] = vx;
      cy[base + r] = px * ux + py * uy + pz * uz;
      cz[base + r] = px * lx + py * ly + pz * lz;
      // Strict monotonicity guarantees a unique root on [xFirst, xLast] for any
      // convex combination of adjacent monotone columns; plateaus, folds, or NaN
      // fall back cleanly to stationBisect.
      if (r > 0 && !(vx > prevX)) mono = 0;
      prevX = vx;
    }
    colMonotone![j] = mono;
    colReady![j] = 1;
  }

  let phaseJ: number = 0;
  let phaseJNext: number = 0;
  let phaseT: number = 0;

  function decodePhase(phase: number): void {
    const turn: number = phase / twoPi;
    const b: number = (turn - Math.floor(turn)) * gPhases;
    const bFloor: number = Math.floor(b);
    phaseJ = bFloor % gPhases;
    phaseJNext = phaseJ + 1 === gPhases ? 0 : phaseJ + 1;
    phaseT = b - bFloor;
  }

  function sampleCachedColumn(
    arr: Float64Array,
    row: number,
    frac: number,
    j: number,
    jNext: number,
    t: number,
  ): number {
    const b0: number = j * gRows + row;
    if (t === 0) {
      return (1 - frac) * arr[b0]! + frac * arr[b0 + 1]!;
    }
    const invT: number = 1 - t;
    const b1: number = jNext * gRows + row;
    return (
      (1 - frac) * (invT * arr[b0]! + t * arr[b1]!) +
      frac * (invT * arr[b0 + 1]! + t * arr[b1 + 1]!)
    );
  }

  let solvedRow: number = 0;
  let solvedFrac: number = 0;
  let solvedStation: number = 0;

  function solveMonotoneGridRow(
    x: number,
    j: number,
    jNext: number,
    t: number,
  ): boolean {
    ensureColumn(j);
    if (colMonotone![j] !== 1) return false;
    const cx: Float64Array = colX!;
    const b0: number = j * gRows;
    if (t === 0) {
      const xFirst: number = cx[b0]!;
      const xLast: number = cx[b0 + gRows - 1]!;
      if (!(xFirst < xLast)) return false;
      if (x <= xFirst) {
        solvedRow = 0;
        solvedFrac = 0;
        solvedStation = skin.first;
        return true;
      }
      if (x >= xLast) {
        solvedRow = gRows - 2;
        solvedFrac = 1;
        solvedStation = skin.tip;
        return true;
      }
      let lo: number = 0;
      let hi: number = gRows - 1;
      const hint: number = colHint![j]!;
      const xHint: number = cx[b0 + hint]!;
      if (xHint < x) {
        if (hint + 1 < gRows && cx[b0 + hint + 1]! >= x) {
          lo = hint;
          hi = hint + 1;
        } else if (hint + 2 < gRows && cx[b0 + hint + 2]! >= x) {
          lo = hint + 1;
          hi = hint + 2;
        } else {
          lo = hint;
        }
      } else if (hint > 0 && cx[b0 + hint - 1]! < x) {
        lo = hint - 1;
        hi = hint;
      } else {
        hi = hint;
      }
      while (hi - lo > 1) {
        const mid: number = (lo + hi) >> 1;
        if (cx[b0 + mid]! < x) lo = mid;
        else hi = mid;
      }
      colHint![j] = lo;
      const x0: number = cx[b0 + lo]!;
      const x1: number = cx[b0 + hi]!;
      if (!(x1 > x0)) return false;
      const frac: number = (x - x0) / (x1 - x0);
      const rawStation: number = gFirst + (lo + frac) * gPitch;
      solvedRow = lo;
      solvedFrac = frac;
      solvedStation =
        rawStation < skin.first
          ? skin.first
          : rawStation > skin.tip
            ? skin.tip
            : rawStation;
      return true;
    }

    ensureColumn(jNext);
    if (colMonotone![jNext] !== 1) return false;
    const invT: number = 1 - t;
    const b1: number = jNext * gRows;
    const xFirst: number = invT * cx[b0]! + t * cx[b1]!;
    const xLast: number =
      invT * cx[b0 + gRows - 1]! + t * cx[b1 + gRows - 1]!;
    if (!(xFirst < xLast)) return false;
    if (x <= xFirst) {
      solvedRow = 0;
      solvedFrac = 0;
      solvedStation = skin.first;
      return true;
    }
    if (x >= xLast) {
      solvedRow = gRows - 2;
      solvedFrac = 1;
      solvedStation = skin.tip;
      return true;
    }
    let lo: number = 0;
    let hi: number = gRows - 1;
    const hint: number = colHint![j]!;
    const xHint: number = invT * cx[b0 + hint]! + t * cx[b1 + hint]!;
    if (xHint < x) {
      if (
        hint + 1 < gRows &&
        invT * cx[b0 + hint + 1]! + t * cx[b1 + hint + 1]! >= x
      ) {
        lo = hint;
        hi = hint + 1;
      } else if (
        hint + 2 < gRows &&
        invT * cx[b0 + hint + 2]! + t * cx[b1 + hint + 2]! >= x
      ) {
        lo = hint + 1;
        hi = hint + 2;
      } else {
        lo = hint;
      }
    } else if (
      hint > 0 &&
      invT * cx[b0 + hint - 1]! + t * cx[b1 + hint - 1]! < x
    ) {
      lo = hint - 1;
      hi = hint;
    } else {
      hi = hint;
    }
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (invT * cx[b0 + mid]! + t * cx[b1 + mid]! < x) lo = mid;
      else hi = mid;
    }
    colHint![j] = lo;
    const x0: number = invT * cx[b0 + lo]! + t * cx[b1 + lo]!;
    const x1: number = invT * cx[b0 + hi]! + t * cx[b1 + hi]!;
    if (!(x1 > x0)) return false;
    const frac: number = (x - x0) / (x1 - x0);
    const rawStation: number = gFirst + (lo + frac) * gPitch;
    solvedRow = lo;
    solvedFrac = frac;
    solvedStation =
      rawStation < skin.first
        ? skin.first
        : rawStation > skin.tip
          ? skin.tip
          : rawStation;
    return true;
  }

  function decodeStationRow(stationValue: number): void {
    const rawA: number = (stationValue - gFirst) / gPitch;
    const a: number =
      rawA < 0 ? 0 : rawA > gRows - 1 ? gRows - 1 : rawA;
    solvedRow = a >= gRows - 1 ? gRows - 2 : Math.floor(a);
    solvedFrac = a - solvedRow;
  }

  function skinPoint(
    stationValue: number,
    phase: number,
  ): AutoMovieVector3Tuple {
    const world: readonly [number, number, number] = skin.point(
      stationValue,
      phase,
    );
    const px: number = world[0] - ox;
    const py: number = world[1] - oy;
    const pz: number = world[2] - oz;
    return [
      px * dx + py * dy + pz * dz,
      px * ux + py * uy + pz * uz,
      px * lx + py * ly + pz * lz,
    ];
  }

  function skinPointX(stationValue: number, phase: number): number {
    const world: readonly [number, number, number] = skin.point(
      stationValue,
      phase,
    );
    return (world[0] - ox) * dx + (world[1] - oy) * dy + (world[2] - oz) * dz;
  }

  function skinPointY(stationValue: number, phase: number): number {
    const world: readonly [number, number, number] = skin.point(
      stationValue,
      phase,
    );
    return (world[0] - ox) * ux + (world[1] - oy) * uy + (world[2] - oz) * uz;
  }

  function skinPointZ(stationValue: number, phase: number): number {
    const world: readonly [number, number, number] = skin.point(
      stationValue,
      phase,
    );
    return (world[0] - ox) * lx + (world[1] - oy) * ly + (world[2] - oz) * lz;
  }

  function at(stationValue: number, phase: number): AutoMovieVector3Tuple {
    if (usableGrid !== undefined) {
      decodePhase(phase);
      ensureColumn(phaseJ);
      if (phaseT !== 0) ensureColumn(phaseJNext);
      decodeStationRow(stationValue);
      return [
        sampleCachedColumn(colX!, solvedRow, solvedFrac, phaseJ, phaseJNext, phaseT),
        sampleCachedColumn(colY!, solvedRow, solvedFrac, phaseJ, phaseJNext, phaseT),
        sampleCachedColumn(colZ!, solvedRow, solvedFrac, phaseJ, phaseJNext, phaseT),
      ];
    }
    return skinPoint(stationValue, phase);
  }

  function stationBisect(x: number, phase: number): number {
    let low: number = skin.first;
    let high: number = skin.tip;
    for (let i: number = 0; i < 24; ++i) {
      const middle: number = (low + high) / 2;
      if (skinPointX(middle, phase) < x) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  function station(x: number, phase: number): number {
    if (usableGrid !== undefined) {
      decodePhase(phase);
      if (solveMonotoneGridRow(x, phaseJ, phaseJNext, phaseT))
        return solvedStation;
    }
    return stationBisect(x, phase);
  }

  function lateralAt(x: number, phase: number): AutoMovieVector3Tuple {
    if (usableGrid !== undefined) {
      decodePhase(phase);
      if (solveMonotoneGridRow(x, phaseJ, phaseJNext, phaseT)) {
        return [
          sampleCachedColumn(colX!, solvedRow, solvedFrac, phaseJ, phaseJNext, phaseT),
          sampleCachedColumn(colY!, solvedRow, solvedFrac, phaseJ, phaseJNext, phaseT),
          sampleCachedColumn(colZ!, solvedRow, solvedFrac, phaseJ, phaseJNext, phaseT),
        ];
      }
    }
    return skinPoint(stationBisect(x, phase), phase);
  }

  function lateralZ(x: number, phase: number): number {
    if (usableGrid !== undefined) {
      decodePhase(phase);
      if (solveMonotoneGridRow(x, phaseJ, phaseJNext, phaseT)) {
        return sampleCachedColumn(
          colZ!,
          solvedRow,
          solvedFrac,
          phaseJ,
          phaseJNext,
          phaseT,
        );
      }
    }
    return skinPointZ(stationBisect(x, phase), phase);
  }

  function crossing(
    x: number,
    z: number,
    from: number,
    to: number,
    faInitial?: number,
    fbInitial?: number,
  ): number {
    let a: number = from;
    let b: number = to;
    let fa: number = faInitial !== undefined ? faInitial : lateralZ(x, a) - z;
    if (fa === 0) return a;
    let fb: number = fbInitial !== undefined ? fbInitial : lateralZ(x, b) - z;
    if (fb === 0) return b;
    if ((fa > 0) === (fb > 0)) {
      const sign: number = Math.sign(fa);
      for (let i: number = 0; i < 48; ++i) {
        const middle: number = (a + b) / 2;
        if (Math.sign(lateralZ(x, middle) - z) === sign) a = middle;
        else b = middle;
      }
      return (a + b) / 2;
    }
    let lastSide: -1 | 0 | 1 = 0;
    for (let i: number = 0; i < 48; ++i) {
      const span: number = b - a;
      if (Math.abs(span) <= 1e-13) break;
      let middle: number = (a + b) / 2;
      if (i % 4 !== 3 && fb !== fa) {
        const secant: number = a - (fa * span) / (fb - fa);
        const margin: number = 0.05 * Math.abs(span);
        const lo: number = Math.min(a, b) + margin;
        const hi: number = Math.max(a, b) - margin;
        if (secant >= lo && secant <= hi) middle = secant;
      }
      const fm: number = lateralZ(x, middle) - z;
      if (fm === 0) return middle;
      if ((fm > 0) === (fa > 0)) {
        a = middle;
        fa = fm;
        if (lastSide === -1) fb *= 0.5;
        lastSide = -1;
      } else {
        b = middle;
        fb = fm;
        if (lastSide === 1) fa *= 0.5;
        lastSide = 1;
      }
    }
    return (a + b) / 2;
  }

  function find(
    x: number,
    around: AutoMovieVector3Tuple[],
    z: number,
  ): { station: number; phase: number; height: number } {
    let best: { station: number; phase: number; height: number } | null = null;
    for (let k: number = 0; k < ringCount; ++k) {
      const a: number = (twoPi * k) / ringCount;
      const b: number = (twoPi * (k + 1)) / ringCount;
      const p: AutoMovieVector3Tuple = around[k]!;
      const q: AutoMovieVector3Tuple = around[(k + 1) % ringCount]!;
      const dp: number = p[2] - z;
      const dq: number = q[2] - z;
      if (dp === 0 || dp * dq < 0) {
        const phase: number = dp === 0 ? a : crossing(x, z, a, b, dp, dq);
        let s: number;
        let height: number;
        if (usableGrid !== undefined) {
          decodePhase(phase);
          if (solveMonotoneGridRow(x, phaseJ, phaseJNext, phaseT)) {
            s = solvedStation;
            height = sampleCachedColumn(
              colY!,
              solvedRow,
              solvedFrac,
              phaseJ,
              phaseJNext,
              phaseT,
            );
          } else {
            s = stationBisect(x, phase);
            height = skinPointY(s, phase);
          }
        } else {
          s = stationBisect(x, phase);
          height = skinPointY(s, phase);
        }
        if (best === null || height > best.height)
          best = { station: s, phase, height };
      }
    }
    if (best === null)
      throw new Error(
        "nail: the skin has no dorsal point " +
          x.toFixed(2) +
          " mm along and " +
          z.toFixed(2) +
          " mm aside; it spans " +
          Math.min(
            ...around.map((p: AutoMovieVector3Tuple): number => p[2]),
          ).toFixed(2) +
          " to " +
          Math.max(
            ...around.map((p: AutoMovieVector3Tuple): number => p[2]),
          ).toFixed(2) +
          " mm there",
      );
    return best;
  }

  function ring(x: number): AutoMovieVector3Tuple[] {
    const out: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(
      ringCount,
    );
    if (usableGrid !== undefined) {
      ensureRingPlan();
      const planJ: Uint32Array = ringPlanJ!;
      const planJNext: Uint32Array = ringPlanJNext!;
      const planT: Float64Array = ringPlanT!;
      for (let k: number = 0; k < ringCount; ++k) {
        const j: number = planJ[k]!;
        const jNext: number = planJNext[k]!;
        const t: number = planT[k]!;
        if (solveMonotoneGridRow(x, j, jNext, t)) {
          out[k] = [
            sampleCachedColumn(colX!, solvedRow, solvedFrac, j, jNext, t),
            sampleCachedColumn(colY!, solvedRow, solvedFrac, j, jNext, t),
            sampleCachedColumn(colZ!, solvedRow, solvedFrac, j, jNext, t),
          ];
        } else {
          const phase: number = (twoPi * k) / ringCount;
          out[k] = skinPoint(stationBisect(x, phase), phase);
        }
      }
      return out;
    }
    for (let k: number = 0; k < ringCount; ++k)
      out[k] = lateralAt(x, (twoPi * k) / ringCount);
    return out;
  }

  function ringYZ(
    x: number,
    outY: Float64Array,
    outZ: Float64Array,
    offset: number,
  ): void {
    if (usableGrid !== undefined) {
      ensureRingPlan();
      const planJ: Uint32Array = ringPlanJ!;
      const planJNext: Uint32Array = ringPlanJNext!;
      const planT: Float64Array = ringPlanT!;
      for (let k: number = 0; k < ringCount; ++k) {
        const j: number = planJ[k]!;
        const jNext: number = planJNext[k]!;
        const t: number = planT[k]!;
        if (solveMonotoneGridRow(x, j, jNext, t)) {
          outY[offset + k] = sampleCachedColumn(
            colY!,
            solvedRow,
            solvedFrac,
            j,
            jNext,
            t,
          );
          outZ[offset + k] = sampleCachedColumn(
            colZ!,
            solvedRow,
            solvedFrac,
            j,
            jNext,
            t,
          );
        } else {
          const phase: number = (twoPi * k) / ringCount;
          const pt: AutoMovieVector3Tuple = skinPoint(stationBisect(x, phase), phase);
          outY[offset + k] = pt[1];
          outZ[offset + k] = pt[2];
        }
      }
      return;
    }
    for (let k: number = 0; k < ringCount; ++k) {
      const pt: AutoMovieVector3Tuple = lateralAt(x, (twoPi * k) / ringCount);
      outY[offset + k] = pt[1];
      outZ[offset + k] = pt[2];
    }
  }

  const ringZScratch: Float64Array = new Float64Array(ringCount);

  function fillRingZ(x: number): [number, number] {
    let least: number = Infinity;
    let greatest: number = -Infinity;
    if (usableGrid !== undefined) {
      ensureRingPlan();
      const planJ: Uint32Array = ringPlanJ!;
      const planJNext: Uint32Array = ringPlanJNext!;
      const planT: Float64Array = ringPlanT!;
      for (let k: number = 0; k < ringCount; ++k) {
        const j: number = planJ[k]!;
        const jNext: number = planJNext[k]!;
        const t: number = planT[k]!;
        let zVal: number;
        if (solveMonotoneGridRow(x, j, jNext, t)) {
          zVal = sampleCachedColumn(colZ!, solvedRow, solvedFrac, j, jNext, t);
        } else {
          const phase: number = (twoPi * k) / ringCount;
          zVal = skinPointZ(stationBisect(x, phase), phase);
        }
        ringZScratch[k] = zVal;
        if (zVal < least) least = zVal;
        if (zVal > greatest) greatest = zVal;
      }
      return [least, greatest];
    }
    for (let k: number = 0; k < ringCount; ++k) {
      const zVal: number = lateralZ(x, (twoPi * k) / ringCount);
      ringZScratch[k] = zVal;
      if (zVal < least) least = zVal;
      if (zVal > greatest) greatest = zVal;
    }
    return [least, greatest];
  }

  function findHeightFromRingZ(
    x: number,
    zTarget: number,
    least: number,
    greatest: number,
  ): number {
    let bestHeight: number = -Infinity;
    let foundAny: boolean = false;
    for (let k: number = 0; k < ringCount; ++k) {
      const pz: number = ringZScratch[k]!;
      const qz: number = ringZScratch[k + 1 === ringCount ? 0 : k + 1]!;
      const dp: number = pz - zTarget;
      const dq: number = qz - zTarget;
      if (dp === 0 || dp * dq < 0) {
        const a: number = (twoPi * k) / ringCount;
        const b: number = (twoPi * (k + 1)) / ringCount;
        const phase: number = dp === 0 ? a : crossing(x, zTarget, a, b, dp, dq);
        let hVal: number;
        if (usableGrid !== undefined) {
          decodePhase(phase);
          if (solveMonotoneGridRow(x, phaseJ, phaseJNext, phaseT)) {
            hVal = sampleCachedColumn(
              colY!,
              solvedRow,
              solvedFrac,
              phaseJ,
              phaseJNext,
              phaseT,
            );
          } else {
            hVal = skinPointY(stationBisect(x, phase), phase);
          }
        } else {
          hVal = skinPointY(stationBisect(x, phase), phase);
        }
        if (!foundAny || hVal > bestHeight) {
          bestHeight = hVal;
          foundAny = true;
        }
      }
    }
    if (!foundAny)
      throw new Error(
        "nail: the skin has no dorsal point " +
          x.toFixed(2) +
          " mm along and " +
          zTarget.toFixed(2) +
          " mm aside; it spans " +
          least.toFixed(2) +
          " to " +
          greatest.toFixed(2) +
          " mm there",
      );
    return bestHeight;
  }

  function extent(x: number): [number, number] {
    return fillRingZ(x);
  }

  function dorsalHeight(x: number): number {
    const [least, greatest]: [number, number] = fillRingZ(x);
    return findHeightFromRingZ(x, (least + greatest) / 2, least, greatest);
  }

  function dorsalExtent(x: number): {
    readonly least: number;
    readonly greatest: number;
    readonly height: number;
  } {
    const [least, greatest]: [number, number] = fillRingZ(x);
    return {
      least,
      greatest,
      height: findHeightFromRingZ(x, (least + greatest) / 2, least, greatest),
    };
  }

  let cachedRowPhases: Float64Array | null = null;
  let cachedRowJ: Uint32Array | null = null;
  let cachedRowJNext: Uint32Array | null = null;
  let cachedRowT: Float64Array | null = null;

  function sampleStationRow(
    stationValue: number,
    phases: Float64Array,
    outX: Float64Array,
    outY: Float64Array,
    outZ: Float64Array,
  ): void {
    const len: number = phases.length;
    if (usableGrid !== undefined) {
      if (cachedRowPhases !== phases) {
        cachedRowPhases = phases;
        cachedRowJ = new Uint32Array(len);
        cachedRowJNext = new Uint32Array(len);
        cachedRowT = new Float64Array(len);
        for (let k: number = 0; k < len; ++k) {
          decodePhase(phases[k]!);
          cachedRowJ[k] = phaseJ;
          cachedRowJNext[k] = phaseJNext;
          cachedRowT[k] = phaseT;
          ensureColumn(phaseJ);
          if (phaseT !== 0) ensureColumn(phaseJNext);
        }
      }
      decodeStationRow(stationValue);
      const rowIdx: number = solvedRow;
      const rowFrac: number = solvedFrac;
      const rJ: Uint32Array = cachedRowJ!;
      const rJNext: Uint32Array = cachedRowJNext!;
      const rT: Float64Array = cachedRowT!;
      for (let k: number = 0; k < len; ++k) {
        const j: number = rJ[k]!;
        const jNext: number = rJNext[k]!;
        const t: number = rT[k]!;
        outX[k] = sampleCachedColumn(colX!, rowIdx, rowFrac, j, jNext, t);
        outY[k] = sampleCachedColumn(colY!, rowIdx, rowFrac, j, jNext, t);
        outZ[k] = sampleCachedColumn(colZ!, rowIdx, rowFrac, j, jNext, t);
      }
      return;
    }
    for (let k: number = 0; k < len; ++k) {
      const world: readonly [number, number, number] = skin.point(
        stationValue,
        phases[k]!,
      );
      const px: number = world[0] - ox;
      const py: number = world[1] - oy;
      const pz: number = world[2] - oz;
      outX[k] = px * dx + py * dy + pz * dz;
      outY[k] = px * ux + py * uy + pz * uz;
      outZ[k] = px * lx + py * ly + pz * lz;
    }
  }

  function cut(x: number): ICut {
    const samples: AutoMovieVector3Tuple[] = ring(x);
    let least: number = Infinity;
    let greatest: number = -Infinity;
    for (let k: number = 0; k < samples.length; ++k) {
      const z: number = samples[k]![2];
      if (z < least) least = z;
      if (z > greatest) greatest = z;
    }
    return {
      ring: samples,
      extent: [least, greatest],
      find: (
        z: number,
      ): { station: number; phase: number; height: number } =>
        find(x, samples, z),
    };
  }
  return {
    lateral,
    at,
    station,
    ring,
    ringYZ,
    extent,
    dorsalHeight,
    dorsalExtent,
    sampleStationRow,
    cut,
  };
}
