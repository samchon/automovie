import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNail,
} from "@automovie/interface";

import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { humanNailSink } from "../../digit/nail/humanNailSink";
import { humanNailStep } from "../../digit/nail/humanNailStep";
import { humanNailTabled } from "../../digit/nail/humanNailTabled";
import { normalizeHumanDirection as unit } from "../../kinematics/direction/normalizeHumanDirection";
import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";
import type { IHumanNailSolverParams } from "./IHumanNailSolverParams";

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

  function peakPositive(values: Float64Array, length: number): number {
    let top: number = 0;
    for (let k: number = 1; k < length; ++k)
      if (values[k]! > values[top]!) top = k;
    const before: number = values[(top + length - 1) % length]!;
    const here: number = values[top]!;
    const after: number = values[(top + 1) % length]!;
    const bend: number = before - 2 * here + after;
    return bend < 0 ? here - (after - before) ** 2 / (8 * bend) : here;
  }

  function peakNegative(values: Float64Array, length: number): number {
    let top: number = 0;
    for (let k: number = 1; k < length; ++k)
      if (values[k]! < values[top]!) top = k;
    const before: number = -values[(top + length - 1) % length]!;
    const here: number = -values[top]!;
    const after: number = -values[(top + 1) % length]!;
    const bend: number = before - 2 * here + after;
    return -(bend < 0 ? here - (after - before) ** 2 / (8 * bend) : here);
  }

  function crestFlat(
    heights: Float64Array,
    laterals: Float64Array,
    length: number,
    z: number,
  ): number {
    let best: number = -Infinity;
    for (let k: number = 0; k < length; ++k) {
      const next: number = k + 1 === length ? 0 : k + 1;
      const pz: number = laterals[k]!;
      const qz: number = laterals[next]!;
      if (pz === qz || (pz - z) * (qz - z) > 0) continue;
      const ph: number = heights[k]!;
      const qh: number = heights[next]!;
      const candidate: number = ph + ((qh - ph) * (z - pz)) / (qz - pz);
      if (candidate > best) best = candidate;
    }
    return best;
  }

  const ringY: Float64Array = new Float64Array(bedStations * ringCount);
  const ringZ: Float64Array = new Float64Array(bedStations * ringCount);
  const turnedH: Float64Array = new Float64Array(ringCount);
  const turnedZ: Float64Array = new Float64Array(ringCount);
  const spanMin: Float64Array = new Float64Array(bedStations);
  const spanMax: Float64Array = new Float64Array(bedStations);
  const middles: Float64Array = new Float64Array(bedStations);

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
      for (let j: number = 0; j < ringCount; ++j) {
        const py: number = ringY[base + j]!;
        const pz: number = ringZ[base + j]!;
        turnedH[j] = py * c + pz * s;
        turnedZ[j] = pz * c - py * s;
      }
      const lo: number = peakNegative(turnedZ, ringCount);
      const hi: number = peakPositive(turnedZ, ringCount);
      spanMin[k] = lo;
      spanMax[k] = hi;
      const midVal: number = (lo + hi) / 2;
      middles[k] = midVal;
      midSum += midVal;
      const spanWidth: number = hi - lo;
      if (k === 0) firstSpanWidth = spanWidth;
      const e: number = Math.min(
        half * Math.min(1, spanWidth / firstSpanWidth),
        0.45 * spanWidth,
      );
      const upper: number = crestFlat(turnedH, turnedZ, ringCount, midVal + e);
      const lower: number = crestFlat(turnedH, turnedZ, ringCount, midVal - e);
      turnSum += -Math.atan2(upper - lower, 2 * e);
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
    const cut: IReader = createReader(skin, frame, ringCount, grid);
    for (let k: number = 0; k < bedStations; ++k) {
      const ringSamples: AutoMovieVector3Tuple[] = cut.ring(bed0[k]!);
      const base: number = k * ringCount;
      for (let j: number = 0; j < ringCount; ++j) {
        const pt: AutoMovieVector3Tuple = ringSamples[j]!;
        ringY[base + j] = pt[1];
        ringZ[base + j] = pt[2];
      }
    }

    const error: number = fitRmsMm / half;
    function cost(by: number): number {
      const turnVal: number = evaluateLevelled(by).turn;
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
      (evaluateLevelled(angle - 0.05).turn -
        evaluateLevelled(angle + 0.05).turn) /
      0.1;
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
      levelling.push([
        target,
        evaluateLevelled(target - finalRollForLevelling).turn,
      ]);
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
    rise = Math.max(rise, (dorsal(rolled.cut(x)) - foldHeight) / (x - fold0));

  const last: number = end - 3 * netScale * rampShare * proportions.fold;
  if (last > fold0 + 1)
    rise = Math.max(
      rise,
      (dorsal(rolled.cut(last)) +
        underShare * proportions.fold -
        (foldHeight - proportions.fold)) /
        (last - fold0),
    );
  const pitch: number = Math.atan(rise);
  const lateral: AutoMovieVector3Tuple = rolled.lateral;
  const distal: AutoMovieVector3Tuple = unit(
    mix(frame.distal, Math.cos(pitch), frame.dorsal, Math.sin(pitch)),
  );
  frame = {
    origin: frame.origin,
    distal,
    dorsal: AutoMovieCoreSolidVector.cross(lateral, distal),
  };
  const read: IReader = createReader(skin, frame, ringCount, grid);

  const at: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    skin.point(foldPoint.station, foldPoint.phase),
    frame.origin,
  );
  const fold: number = AutoMovieCoreSolidVector.dot(at, frame.distal);
  const crown: number =
    AutoMovieCoreSolidVector.dot(at, frame.dorsal) - proportions.fold;
  const tip: number = read.at(skin.tip, 0)[0];
  function height(x: number): number {
    return dorsal(read.cut(x));
  }

  // 4. Locate the distal free edge where the crown clears the skin by one thickness.
  function proud(cut: ICut): number {
    return crown - dorsal(cut) - proportions.thickness;
  }
  let high: number = tip - 1e-3;
  let low: number = high;
  let cut: ICut = read.cut(low);
  const tipGap: number = proud(cut);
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
  for (let gap: number = tipGap; low > fold; gap = proud(cut)) {
    if (!spansPlate(sides.at(-1))) sides.push([low, ...cut.extent]);
    if (gap < 0) break;
    high = low;
    low -= 0.1;
    if (low <= fold) break;
    cut = read.cut(low);
  }
  low = Math.max(low, fold);
  for (let i: number = 0; i < 48; ++i) {
    const middle: number = (low + high) / 2;
    if (middle === low || middle === high) break;
    if (proud(read.cut(middle)) < 0) low = middle;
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
  function lifted(x: number): number {
    return x <= fold || x >= free ? 0 : humanNailTabled(arch, x);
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
  function between(x: number): ISection {
    let i: number = 0;
    while (i < sections.length - 2 && x >= stations[i + 1]!) i += 1;
    const [a, b]: [ISection, ISection] = [sections[i]!, sections[i + 1]!];
    const t: number = Math.max(
      0,
      Math.min(1, (x - stations[i]!) / (stations[i + 1]! - stations[i]!)),
    );
    function lerp(p: number, q: number): number {
      return p + (q - p) * t;
    }
    return {
      edge: lerp(a.edge, b.edge),
      side: lerp(a.side, b.side),
      drop: lerp(a.drop, b.drop),
      weight: lerp(a.weight, b.weight),
      sagitta: lerp(a.sagitta, b.sagitta),
      turn: lerp(a.turn, b.turn),
      under: lerp(a.under, b.under),
      reach: lerp(a.reach, b.reach),
    };
  }
  function face(x: number, z: number): number {
    const s: ISection = between(x);
    function over(v: number): number {
      return (
        below -
        humanNailSink(s.side, s.drop, s.weight, Math.min(Math.abs(v), s.side))
      );
    }
    let v: number = z;
    for (let i: number = 0; i < 6; ++i)
      v = (z - over(v) * Math.sin(s.turn)) / Math.cos(s.turn);
    return (
      crown +
      lifted(x) -
      below +
      over(v) * Math.cos(s.turn) -
      v * Math.sin(s.turn)
    );
  }

  const frontCount: number = 2 * Math.ceil(half / (netScale * ramp)) + 1;
  const lastSide: [number, number, number] | undefined = sides.at(-1);
  for (
    let x: number = lastSide === undefined ? tip - 1e-3 : lastSide[0] - 0.1;
    x > fold && !spansPlate(sides.at(-1));
    x -= 0.1
  )
    sides.push([x, ...read.cut(x).extent]);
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
  const frontLeast: number = Math.min(
    ...front.map((row: [number, number]): number => row[1]),
  );
  const frontMost: number = Math.max(
    ...front.map((row: [number, number]): number => row[1]),
  );

  function room(s: ISection): number {
    return Math.max(proportions.thickness, s.reach - s.edge);
  }
  const deep: number = half / (2 * proportions.lunula);
  const bend: number = fold + deep;
  const wide: number = between(bend).edge;
  const beside: number = room(between(bend));
  function lowering(x: number, y: number, z: number, sharp: boolean): number {
    const s: ISection = between(x);
    let [share, limit]: [number, number] = [
      humanNailStep(1 + (s.edge - Math.abs(z)) / room(s)),
      s.edge,
    ];
    if (x < bend) {
      const [along, aside]: [number, number] = [bend - x, Math.abs(z)];
      const inner: number = Math.hypot(along / deep, aside / wide);
      const outer: number = Math.hypot(
        along / (deep + 2 * ramp),
        aside / (wide + beside),
      );
      share =
        inner <= 1
          ? 1
          : outer >= 1
            ? 0
            : humanNailStep((1 / outer - 1) / (1 / outer - 1 / inner));
      limit = along >= deep ? 0 : wide * Math.sqrt(1 - (along / deep) ** 2);
    }
    const left: number = humanNailTabled(front, z) - x;
    const slope: number = humanNailStep(left / (2 * ramp));
    const over: number =
      y -
      (face(x, Math.max(-limit, Math.min(limit, z))) -
        underShare * proportions.fold);
    return (
      share *
      (sharp ? humanNailStep(left / proportions.thickness) - slope : slope) *
      over
    );
  }

  const cell: number = netScale * ramp;
  const reachOut: number = 2 * ramp + 3 * cell;
  const midway: number = (fold + edge) / 2;
  const walled: number = between(midway).edge + room(between(midway));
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

  function fill(
    rowCount: number,
    from: number,
    to: number,
    sharp: boolean,
  ): number[] {
    const out: number[] = [];
    for (let i: number = 0; i < rowCount; ++i) {
      const s: number = Math.max(
        skin.first,
        Math.min(skin.tip, from + ((to - from) * (i - 1)) / (rowCount - 3)),
      );
      const points: AutoMovieVector3Tuple[] = Array.from(
        { length: columns },
        (_: unknown, j: number): AutoMovieVector3Tuple =>
          read.at(s, net.phases[0] + (span * (j - 1)) / (columns - 3)),
      );
      let [least, greatest]: [number, number] = [0, 0];
      for (let j: number = 1; j < columns; ++j) {
        if (points[j]![2] < points[least]![2]) least = j;
        if (points[j]![2] > points[greatest]![2]) greatest = j;
      }
      for (let j: number = 0; j < columns; ++j) {
        const p: AutoMovieVector3Tuple = points[j]!;
        const d: number =
          j < Math.min(least, greatest) || j > Math.max(least, greatest)
            ? 0
            : lowering(p[0], p[1], p[2], sharp);
        const outer: boolean =
          i < 3 || j < 3 || i >= rowCount - 3 || j >= columns - 3;
        if (outer && Math.abs(d) > clipped) {
          clipped = Math.abs(d);
          clippedAt = [p[0], p[2]];
          clippedIn = [sharp ? 1 : 0, i, j, rowCount, columns];
        }
        out.push(outer ? 0 : -d);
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
              windowCut.find(mid(windowCut) + between(midway).edge).phase -
                around0,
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
      humanNailSink(side, (2 * w * w * side * side) / radius, w, edge) - sagitta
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
  const usableGrid: IHumanNailSkinGrid | undefined =
    grid !== undefined &&
    grid.rows >= 2 &&
    grid.phaseSamples >= 2 &&
    grid.pitch > 0 &&
    grid.net.length === grid.rows * grid.phaseSamples * 3 &&
    Math.abs(grid.first - skin.first) <= 1e-12 &&
    Math.abs(grid.first + grid.pitch * (grid.rows - 1) - skin.tip) <= 1e-9
      ? grid
      : undefined;

  let gx: number = 0;
  let gy: number = 0;
  let gz: number = 0;

  function sampleGridOffset(
    g: IHumanNailSkinGrid,
    station: number,
    phase: number,
  ): void {
    const gNet: Float64Array = g.net;
    const gRows: number = g.rows;
    const gPhases: number = g.phaseSamples;
    const rawA: number = (station - g.first) / g.pitch;
    const a: number = rawA < 0 ? 0 : rawA > gRows - 1 ? gRows - 1 : rawA;
    const i: number = a >= gRows - 1 ? gRows - 2 : Math.floor(a);
    const s: number = a - i;
    const invS: number = 1 - s;
    const turn: number = phase / twoPi;
    const b: number = (turn - Math.floor(turn)) * gPhases;
    const bFloor: number = Math.floor(b);
    const j: number = bFloor % gPhases;
    const jNext: number = j + 1 === gPhases ? 0 : j + 1;
    const t: number = b - bFloor;
    const invT: number = 1 - t;
    const row0: number = i * gPhases;
    const row1: number = row0 + gPhases;
    const pOff: number = (row0 + j) * 3;
    const qOff: number = (row0 + jNext) * 3;
    const rOff: number = (row1 + j) * 3;
    const wOff: number = (row1 + jNext) * 3;
    gx =
      invS * (invT * gNet[pOff]! + t * gNet[qOff]!) +
      s * (invT * gNet[rOff]! + t * gNet[wOff]!) -
      ox;
    gy =
      invS * (invT * gNet[pOff + 1]! + t * gNet[qOff + 1]!) +
      s * (invT * gNet[rOff + 1]! + t * gNet[wOff + 1]!) -
      oy;
    gz =
      invS * (invT * gNet[pOff + 2]! + t * gNet[qOff + 2]!) +
      s * (invT * gNet[rOff + 2]! + t * gNet[wOff + 2]!) -
      oz;
  }

  function at(station: number, phase: number): AutoMovieVector3Tuple {
    if (usableGrid !== undefined) {
      sampleGridOffset(usableGrid, station, phase);
      return [
        gx * dx + gy * dy + gz * dz,
        gx * ux + gy * uy + gz * uz,
        gx * lx + gy * ly + gz * lz,
      ];
    }
    const world: readonly [number, number, number] = skin.point(station, phase);
    const px: number = world[0] - ox;
    const py: number = world[1] - oy;
    const pz: number = world[2] - oz;
    return [
      px * dx + py * dy + pz * dz,
      px * ux + py * uy + pz * uz,
      px * lx + py * ly + pz * lz,
    ];
  }

  function atX(station: number, phase: number): number {
    if (usableGrid !== undefined) {
      sampleGridOffset(usableGrid, station, phase);
      return gx * dx + gy * dy + gz * dz;
    }
    const world: readonly [number, number, number] = skin.point(station, phase);
    return (world[0] - ox) * dx + (world[1] - oy) * dy + (world[2] - oz) * dz;
  }

  function atY(station: number, phase: number): number {
    if (usableGrid !== undefined) {
      sampleGridOffset(usableGrid, station, phase);
      return gx * ux + gy * uy + gz * uz;
    }
    const world: readonly [number, number, number] = skin.point(station, phase);
    return (world[0] - ox) * ux + (world[1] - oy) * uy + (world[2] - oz) * uz;
  }

  function atZ(station: number, phase: number): number {
    if (usableGrid !== undefined) {
      sampleGridOffset(usableGrid, station, phase);
      return gx * lx + gy * ly + gz * lz;
    }
    const world: readonly [number, number, number] = skin.point(station, phase);
    return (world[0] - ox) * lx + (world[1] - oy) * ly + (world[2] - oz) * lz;
  }

  function stationBisect(x: number, phase: number): number {
    let low: number = skin.first;
    let high: number = skin.tip;
    for (let i: number = 0; i < 24; ++i) {
      const middle: number = (low + high) / 2;
      if (atX(middle, phase) < x) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  function station(x: number, phase: number): number {
    if (usableGrid !== undefined) {
      const gNet: Float64Array = usableGrid.net;
      const gRows: number = usableGrid.rows;
      const gPhases: number = usableGrid.phaseSamples;
      const turn: number = phase / twoPi;
      const b: number = (turn - Math.floor(turn)) * gPhases;
      const bFloor: number = Math.floor(b);
      const j: number = bFloor % gPhases;
      const jNext: number = j + 1 === gPhases ? 0 : j + 1;
      const t: number = b - bFloor;
      const invT: number = 1 - t;
      function rowX(row: number): number {
        const rowBase: number = row * gPhases;
        const pOff: number = (rowBase + j) * 3;
        const qOff: number = (rowBase + jNext) * 3;
        const px: number = invT * gNet[pOff]! + t * gNet[qOff]! - ox;
        const py: number = invT * gNet[pOff + 1]! + t * gNet[qOff + 1]! - oy;
        const pz: number = invT * gNet[pOff + 2]! + t * gNet[qOff + 2]! - oz;
        return px * dx + py * dy + pz * dz;
      }
      const xFirst: number = rowX(0);
      const xLast: number = rowX(gRows - 1);
      if (xFirst < xLast) {
        if (x <= xFirst) return skin.first;
        if (x >= xLast) return skin.tip;
        let lo: number = 0;
        let hi: number = gRows - 1;
        while (hi - lo > 1) {
          const mid: number = (lo + hi) >> 1;
          if (rowX(mid) < x) lo = mid;
          else hi = mid;
        }
        const x0: number = rowX(lo);
        const x1: number = rowX(hi);
        if (x0 <= x && x <= x1 && x1 > x0) {
          const solved: number =
            usableGrid.first + (lo + (x - x0) / (x1 - x0)) * usableGrid.pitch;
          return solved < skin.first
            ? skin.first
            : solved > skin.tip
              ? skin.tip
              : solved;
        }
      }
    }
    return stationBisect(x, phase);
  }

  function lateralAt(x: number, phase: number): AutoMovieVector3Tuple {
    return at(station(x, phase), phase);
  }

  function lateralZ(x: number, phase: number): number {
    return atZ(station(x, phase), phase);
  }

  function crossing(
    x: number,
    z: number,
    from: number,
    to: number,
  ): number {
    let a: number = from;
    let b: number = to;
    let fa: number = lateralZ(x, a) - z;
    if (fa === 0) return a;
    let fb: number = lateralZ(x, b) - z;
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
      if (p[2] - z === 0 || (p[2] - z) * (q[2] - z) < 0) {
        const phase: number = crossing(x, z, a, b);
        const s: number = station(x, phase);
        const height: number = atY(s, phase);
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
    for (let k: number = 0; k < ringCount; ++k)
      out[k] = lateralAt(x, (twoPi * k) / ringCount);
    return out;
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
  return { lateral, at, station, ring, cut };
}
