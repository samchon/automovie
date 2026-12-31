import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { ICoverMeasure } from "../rig-asking/ICoverMeasure";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import { relateHold } from "../statement-measuring/relateHold";
import type { IPoseProblem } from "./IPoseProblem";

const RADIAN = Math.PI / 180;

/**
 * Keep a whole surface on the same side of its bearer. A maximum over a cell can
 * switch between faces or occur inside an edge. Difference that distance in the
 * relative link frame using the swept columns, without posing the rig again.
 */
export function coverRow(
  scene: Parameters<typeof relateHold>[0],
  ask: IPoseProblem.IKeptFrames["ask"],
  cover: ICoverMeasure,
  findings: StagedFinding[],
): IComparedRow | null {
  const seen = takeStaged(relateHold(scene, ask, null), findings);
  if (!seen) return null;
  const { value, change: axes, drifts, active } = seen;
  const tolerance = ask.tolerance.distance;
  const turn = new Float64Array(4);
  const distance = (at: Float64Array): number => {
    AutoMovieGeometryRotationVectorOperations.turnOfVector(
      at[3]! * RADIAN,
      at[4]! * RADIAN,
      at[5]! * RADIAN,
      turn,
      0,
    );
    return cover.miss({
      position: { x: at[0]!, y: at[1]!, z: at[2]! },
      rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! },
    });
  };
  const miss = distance(value);
  const change = new Float64Array(scene.width + 1);
  if (miss > 0) {
    const arm = cover.ballA.radius + AutoMovieGeometryVector3.length(cover.ballA.centre);
    const at = value.slice();
    // Keep the chord short of the other side of the surface and above
    // the rounding of a translation at this distance from the link.
    const span = Math.max(
      Math.min(tolerance / 8, miss / 4),
      Math.sqrt(Number.EPSILON) * Math.max(arm, Math.abs(at[0]!), Math.abs(at[1]!), Math.abs(at[2]!)),
    );
    const count: number = active?.length ?? change.length;
    const used: Uint8Array = new Uint8Array(6);
    let usedAxes: number = 0;
    for (let i = 0; i < count; ++i) {
      const column = active ? active[i]! : i;
      for (let k = 0; k < 6; ++k) {
        if (used[k] === 0 && axes[k]![column] !== 0) {
          used[k] = 1;
          ++usedAxes;
        }
      }
      if (usedAxes === 6) break;
    }
    let chained: boolean = count > usedAxes && usedAxes > 0;
    const grad: Float64Array = new Float64Array(6);
    if (chained) {
      for (let k = 0; k < 6; ++k) {
        if (used[k] === 0) continue;
        const scale: number = k < 3 ? 1 : arm * RADIAN;
        if (scale === 0) continue;
        const step: number = span / scale;
        const base: number = value[k]!;
        at[k] = base - step;
        const before = distance(at);
        at[k] = base + step;
        const after = distance(at);
        at[k] = base;
        // On a ridge/kink (both sides lower than miss) directional derivatives are non-linear; fall back to columns.
        if (before < miss && after < miss) {
          chained = false;
          break;
        }
        grad[k] = (before - after) / (2 * step);
      }
    }
    if (chained) {
      for (let i = 0; i < count; ++i) {
        const column = active ? active[i]! : i;
        let slope: number = 0;
        for (let k = 0; k < 6; ++k) slope += grad[k]! * axes[k]![column]!;
        change[column] = slope;
      }
    } else {
      for (let i = 0; i < count; ++i) {
        const column = active ? active[i]! : i;
        const length = AutoMovieGeometryMath.hypot(axes[0]![column]!, axes[1]![column]!, axes[2]![column]!) +
          arm * RADIAN * AutoMovieGeometryMath.hypot(axes[3]![column]!, axes[4]![column]!, axes[5]![column]!);
        if (length === 0) continue;
        const step = span / length;
        for (let k = 0; k < 6; ++k) at[k] = value[k]! - step * axes[k]![column]!;
        const before = distance(at);
        for (let k = 0; k < 6; ++k) at[k] = value[k]! + step * axes[k]![column]!;
        const after = distance(at);
        // On the axis of a round side both directions can reduce penetration.
        change[column] = before < miss && after < miss
          ? (miss - after) / step
          : (before - after) / (2 * step);
      }
    }
  }
  return {
    part: null,
    pair: -1,
    value: -miss,
    unit: "m",
    tolerance,
    asked: { least: 0, most: Infinity, leastRate: 0, mostRate: 0 },
    change,
    drifts,
    ...(active && { active }),
  };
}
