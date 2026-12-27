import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations as Turns,
  AutoMovieGeometryVector3 as V,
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
    Turns.turnOfVector(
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
    const arm = cover.ballA.radius + V.length(cover.ballA.centre);
    const at = value.slice();
    // Keep the chord short of the other side of the surface and above
    // the rounding of a translation at this distance from the link.
    const span = Math.max(
      Math.min(tolerance / 8, miss / 4),
      Math.sqrt(Number.EPSILON) * Math.max(arm, Math.abs(at[0]!), Math.abs(at[1]!), Math.abs(at[2]!)),
    );
    for (let i = 0; i < (active?.length ?? change.length); ++i) {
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
