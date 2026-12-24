import type { IAutoMovieStagingResult } from "@automovie/interface";

import { DIRECTION_NAMES } from "../staging-reading/DIRECTION_NAMES";
import type { IAskedRange } from "./IAskedRange";
import type { IComparedRow } from "./IComparedRow";
import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { refuseMeasured } from "./refuseMeasured";
import { relateHold } from "./relateHold";

/**
 * One row for each direction that a relation or a goal holds, keeps or bounds.
 *
 * What is kept is measured in the pose of its moment by the same rule, and a slip counts
 * from the pose in which the surfaces began to lie on each other.
 */
export function measureHold(
  scene: IMeasuringScene,
  ask: Extract<StatementAsk, { readonly type: "hold" }>,
  statement: number,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const then = (moment: number): IAutoMovieStagingResult<Float64Array> => {
    const kept: IMeasuringScene | undefined = scene.kept.get(moment);
    if (kept === undefined)
      return refuseMeasured(
        statement, "missing", `The pose at moment ${moment}`, `A value is kept from moment ${moment}, and the bodies there are not given.`,
        "Find the pose of that moment first, and hand it on.",
      );
    const seen: IAutoMovieStagingResult<IComparison> = relateHold(kept, ask, null);
    return seen.success ? { success: true, value: seen.value.value } : seen;
  };

  const from: number = ask.surfaces?.from ?? -1;
  const begun: IAutoMovieStagingResult<Float64Array> = from < 0 ? { success: true, value: new Float64Array(6) } : then(from);
  if (!begun.success) return begun;
  const slipped = (axis: number): number => (axis === 0 || axis === 2 ? begun.value[axis]! : 0);
  const asked: (IAskedRange | null)[] = [];
  for (const [axis, direction] of ask.directions.entries()) {
    if (direction?.type !== "kept") {
      asked.push(direction);
      continue;
    }
    const kept: IAutoMovieStagingResult<Float64Array> = then(direction.moment);
    if (!kept.success) return kept;
    const value: number = kept.value[axis]! - slipped(axis);
    asked.push({ least: value, most: value, leastRate: 0, mostRate: 0 });
  }

  const seen: IAutoMovieStagingResult<IComparison> = relateHold(scene, ask, asked.slice(3));
  if (!seen.success) return seen;
  const { value, change, drifts } = seen.value;
  return {
    success: true,
    value: DIRECTION_NAMES.flatMap((part, axis: number): readonly IComparedRow[] => {
      const range: IAskedRange | null = asked[axis]!;
      return range === null ? [] : [{
        part, pair: -1, value: value[axis]! - slipped(axis), unit: axis < 3 ? "m" : "deg", asked: range,
        tolerance: axis < 3 ? ask.tolerance.distance : ask.tolerance.angle, change: change[axis]!, drifts,
      }];
    }),
  };
}
