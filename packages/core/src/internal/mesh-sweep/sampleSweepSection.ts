import type {
  IAutoMovieSampleSweepSection,
  IAutoMovieSweepSection,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import type { ISampleSweepSectionCurve } from "./ISampleSweepSectionCurve";
import { SWEEP_POLAR_BISECTIONS } from "./SWEEP_POLAR_BISECTIONS";
import { SWEEP_POLAR_BRACKET_DENSITY } from "./SWEEP_POLAR_BRACKET_DENSITY";
import { SWEEP_POLAR_MINIMUM_SAMPLES } from "./SWEEP_POLAR_MINIMUM_SAMPLES";
import { interpolateSpline } from "./interpolateSpline";
import { parameterizeSweepSection } from "./parameterizeSweepSection";

/** Sample positive radii in metres at evenly spaced polar angles. */
export function sampleSweepSection(
  props: IAutoMovieSampleSweepSection.IProps,
): number[] {
  const { section, count }: typeof props = props;
  if (count < 3)
    throw new Error("section sampling needs an integer count of at least 3");
  const angles: number[] = Array.from(
    { length: count },
    (_: unknown, k: number): number => (2 * Math.PI * k) / count,
  );
  if (section.type === "radial") {
    const m: number = section.radii.length;
    if (m < 3) throw new Error("radial section needs at least three radii");
    section.radii.forEach((r: number, k: number): void => {
      if (r <= 0)
        throw new Error(`radial section radius ${k} must be positive`);
    });
    const radius: (angle: number) => number = interpolateSpline({
      knots: section.radii.map(
        (_: number, k: number): number => (2 * Math.PI * k) / m,
      ),
      values: section.radii,
      period: 2 * Math.PI,
    });
    return angles.map((angle: number): number => {
      const value: number = radius(angle);
      if (value <= 0)
        throw new Error(`radial section is not positive at angle ${angle}`);
      return value;
    });
  }
  const curve: ISampleSweepSectionCurve = parameterizeSweepSection(section);
  if (
    section.type === "superellipse" &&
    (section.centre?.x ?? 0) === 0 &&
    (section.centre?.y ?? 0) === 0
  ) {
    // a centred superellipse's quadrant is |x / a|^n + |y / b|^n = 1, so its polar radius is closed-form
    const half: number[] = [
      section.right,
      section.up,
      section.left,
      section.down,
    ];
    const exponents: number[] = [
      section.exponents.upperRight,
      section.exponents.upperLeft,
      section.exponents.lowerLeft,
      section.exponents.lowerRight,
    ];
    return angles.map((angle: number): number => {
      const q: number = Math.min(3, Math.floor(angle / (Math.PI / 2)));
      const n: number = exponents[q]!;
      const a: number = half[q % 2 === 0 ? q : (q + 1) % 4]!;
      const b: number = half[q % 2 === 0 ? q + 1 : q]!;
      return (
        powBinary64(powBinary64(Math.abs(Math.cos(angle) / a), n) +
          powBinary64(Math.abs(Math.sin(angle) / b), n), -1 / n)
      );
    });
  }
  const samples: number = Math.max(
    SWEEP_POLAR_MINIMUM_SAMPLES,
    SWEEP_POLAR_BRACKET_DENSITY * curve.segments,
  );
  // unwrapped polar angle at each walk parameter, strictly increasing by one turn
  const ts: number[] = [];
  const phis: number[] = [];
  let previous: number = 0;
  let previousRaw: number = 0;
  for (let i: number = 0; i <= samples; ++i) {
    const t: number = i / samples;
    const p: IAutoMovieSweepSection.IPoint = curve.point(t);
    if (Math.hypot(p.x, p.y) === 0)
      throw new Error("section curve passes through its origin");
    const raw: number = Math.atan2(p.y, p.x);
    let phi: number = raw;
    if (i > 0) {
      let step: number = raw - previousRaw;
      step -= 2 * Math.PI * Math.round(step / (2 * Math.PI));
      if (step <= 0)
        throw new Error(
          "section curve must be star-shaped about its origin and counterclockwise",
        );
      phi = previous + step;
    }
    ts.push(t);
    phis.push(phi);
    previous = phi;
    previousRaw = raw;
  }
  if (Math.abs(phis[samples]! - phis[0]! - 2 * Math.PI) > 1e-6)
    throw new Error("section curve must turn once about its origin");
  function angleAt(t: number, near: number): number {
    const p: IAutoMovieSweepSection.IPoint = curve.point(t);
    let phi: number = Math.atan2(p.y, p.x);
    phi += 2 * Math.PI * Math.round((near - phi) / (2 * Math.PI));
    return phi;
  }
  return angles.map((target: number): number => {
    // the target on the walk's unwrapped scale
    const goal: number =
      target + 2 * Math.PI * Math.ceil((phis[0]! - target) / (2 * Math.PI));
    let low: number = 0;
    let high: number = samples;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (phis[middle]! <= goal) low = middle;
      else high = middle;
    }
    const a: number = ts[low]!;
    const b: number = ts[high]!;
    const p: IAutoMovieSweepSection.IPoint = curve.point(
      bracketedBisection(
        (t: number): boolean => angleAt(t, goal) <= goal,
        a,
        b,
        (b - a) * 2 ** (0.5 - SWEEP_POLAR_BISECTIONS),
        "middle",
      ),
    );
    return Math.hypot(p.x, p.y);
  });
}
