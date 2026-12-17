import { AutoMovieCoreMotionBound } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareReadPreparedComponent } from "../prepared-track-sampling/prepareReadPreparedComponent";
import { HUMAN_GROUP_WORLD_AXES } from "./HUMAN_GROUP_WORLD_AXES";
import type { HumanGroupCellAxis } from "./HumanGroupCellAxis";
import type { HumanGroupWorldAxis } from "./HumanGroupWorldAxis";
import type { IHumanGroupAngularWriter } from "./IHumanGroupAngularWriter";
import type { IHumanGroupTurnKey } from "./IHumanGroupTurnKey";
import { cellHumanGroupAxis } from "./cellHumanGroupAxis";
import { isHumanGroupNeutral } from "./isHumanGroupNeutral";
import { isSameHumanGroupTurnKey } from "./isSameHumanGroupTurnKey";
import { upperFloat64 as upper } from "./upperFloat64";

/**
 * Each cell follows one world axis on the admitted Y-X-Z branch. At a key
 * the display selects the next origin and polynomial. At an axis change,
 * the placed rotations must both be neutral and the body must be at rest.
 */
export function humanGroupTurnRefusal(
  curve: IAutoMovieMotionHumanPreparedCurve,
  rates: IHumanGroupAngularWriter["curve"],
  origins: readonly number[],
): string | undefined {
  const { times, coefficients, degree } = curve;
  const axes: readonly HumanGroupCellAxis[] = times.slice(0, -1).map(
    (_, cell) => cellHumanGroupAxis(curve, origins, cell),
  );
  const read: readonly ((cell: number, time: number) => number)[] = HUMAN_GROUP_WORLD_AXES.map(
    (axis) => prepareReadPreparedComponent(curve, axis),
  );
  const multiple: boolean = axes.length > 1;
  let axis: HumanGroupWorldAxis = axes.find((value) => value !== "mixed" && value !== "neutral") ??
    0;
  let prior: IHumanGroupTurnKey | undefined;
  let changed: boolean = false;
  for (const [cell, cellKind] of axes.entries()) {
    if (cellKind === "mixed")
      return "the group turn needs a single world axis in each cell";
    const next: HumanGroupWorldAxis = cellKind === "neutral" ? axis : cellKind;
    const start: number = times[cell]!;
    const end: number = times[cell + 1]!;
    const span: number = end - start;
    const first: number = (3 * cell + next) * (degree + 1);
    const component: number = origins[4 * cell + next]!;
    const w: number = origins[4 * cell + 3]!;
    const initial: number = coefficients[first]!;
    if (!isSameHumanGroupTurnKey(Math.hypot(component, w), 1))
      return "the group turn needs a unit quaternion at each cell origin";
    if (next === 0) {
      const speed: number | undefined = rates.rate({ start, end });
      // atan(u) <= u for u >= 0. The full interval stays clear of gimbal lock.
      const excursion: number | undefined = w === 0 || speed === undefined
        ? undefined
        : AutoMovieCoreMotionBound.chainSpeed(
            upper(2 * Math.abs(component / w)),
            [1, speed],
            [Math.abs(initial), upper(span)],
          );
      if (excursion === undefined || excursion > Math.PI / 4)
        return "the group needs each pitch interval bounded within 45 degrees of neutral";
    }

    const origin: IAutoMovieQuaternion = {
      x: origins[4 * cell]!,
      y: origins[4 * cell + 1]!,
      z: origins[4 * cell + 2]!,
      w,
    };
    const originAngle: number = 2 *
      Math.atan2(w < 0 ? -component : component, Math.abs(w));
    const startRate: number = degree === 0 ? 0 : coefficients[first + 1]!;
    if (prior !== undefined && axis !== next) {
      if (changed) return "the group turn can change world axis only once";
      if (
        !isHumanGroupNeutral(prior.origin, axis, prior.value) ||
        !isHumanGroupNeutral(origin, next, initial)
      )
        return "the group turn needs a shared neutral orientation at its axis change";
      if (prior.rate !== 0 || startRate !== 0)
        return "the group turn needs zero angular rate at its axis change";
      changed = true;
    } else {
      if (
        prior !== undefined &&
        !isSameHumanGroupTurnKey(prior.angle, originAngle + initial)
      )
        return "the group turn orientation is discontinuous at a cell seam";
      if (multiple && !isSameHumanGroupTurnKey(prior?.rate ?? 0, startRate))
        return "the group turn angular rate is discontinuous at a cell seam or held end";
    }
    const value: number = read[next]!(cell, end);
    let rate: number = 0;
    for (let power: number = degree; power > 0; --power)
      rate = rate * span + power * coefficients[first + power]!;
    prior = { origin, value, angle: originAngle + value, rate };
    axis = next;
  }
  if (
    multiple &&
    prior !== undefined &&
    !isSameHumanGroupTurnKey(prior.rate, 0)
  )
    return "the group turn angular rate is discontinuous at a held end";
  return undefined;
}
