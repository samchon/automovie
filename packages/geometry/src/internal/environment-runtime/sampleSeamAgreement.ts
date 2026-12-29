import type {
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { terrainBorderStations } from "./terrainBorderStations";

/**
 * Sample height agreement between two ground rules across the ENTIRE shared border
 * interval `[start, end]` without endpoint shortcuts (#8816).
 *
 * For affine rules (`constant` / `plane`) both endpoints are exact; for nonlinear
 * rules (`heightfield` / `graded` / `noise`) stations are sampled strictly along the
 * 1D border segment (independent of parcel interior extent).
 */
export function sampleSeamAgreement(props: {
  readonly start: IAutoMovieVector3;
  readonly end: IAutoMovieVector3;
  readonly ruleA: IAutoMovieHeightRule;
  readonly ruleB: IAutoMovieHeightRule;
  readonly heightA: (x: number, z: number) => number;
  readonly heightB: (x: number, z: number) => number;
  readonly eps: number;
  readonly onSample?: (point: IAutoMovieVector3) => void;
}): {
  readonly agrees: boolean;
  readonly maxHeightDiff: number;
  readonly worstPoint: IAutoMovieVector3;
  readonly samplesChecked: number;
} {
  const { start, end, ruleA, ruleB, heightA, heightB, eps, onSample } = props;
  const span: number = hypotBinary64(end.x - start.x, end.z - start.z);
  const affineA: boolean = ruleA.kind === "constant" || ruleA.kind === "plane";
  const affineB: boolean = ruleB.kind === "constant" || ruleB.kind === "plane";

  let steps: number = 1;
  if (!affineA || !affineB) {
    const stepSize: number = Math.min(
      borderStepOf(ruleA),
      borderStepOf(ruleB),
    );
    steps = Math.max(4, Math.min(256, Math.ceil(span / stepSize)));
  }

  let maxHeightDiff: number = 0;
  let worstPoint: IAutoMovieVector3 = start;
  let samplesChecked: number = 0;

  for (const t of terrainBorderStations(start, end, ruleA, ruleB, steps)) {
    const x: number = start.x + (end.x - start.x) * t;
    const z: number = start.z + (end.z - start.z) * t;
    const ha: number = heightA(x, z);
    const hb: number = heightB(x, z);
    const samplePoint: IAutoMovieVector3 = { x, y: ha, z };
    onSample?.(samplePoint);
    ++samplesChecked;
    const diff: number = Math.abs(ha - hb);
    if (diff > maxHeightDiff) {
      maxHeightDiff = diff;
      worstPoint = samplePoint;
    }
  }

  return {
    agrees: maxHeightDiff <= eps,
    maxHeightDiff,
    worstPoint,
    samplesChecked,
  };
}

function borderStepOf(rule: IAutoMovieHeightRule): number {
  if (rule.kind === "heightfield") {
    const cell: number = Math.min(rule.spacingX, rule.spacingZ);
    return cell > 0 ? cell : 1;
  }
  if (rule.kind === "graded") {
    if (rule.relief.kind === "noise" && rule.relief.wavelength > 0) {
      return rule.relief.wavelength * 0.25;
    }
    return 1;
  }
  return Infinity;
}
