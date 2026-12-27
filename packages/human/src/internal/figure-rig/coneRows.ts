import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { IAutoMovieRigRangeBy } from "@automovie/interface";

import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import { ROW_MISS } from "./ROW_MISS";
import { sampleLaw } from "./sampleLaw";

/**
 * The abduction of a joint at each flexion, where flexion opens it further or a cone holds both
 * together.
 *
 * The cone is that of the skin: `2 acos(cos(flexion / 2) cos(abduction / 2))` stays within
 * `swingDeg`. Solved for one of both angles it is a range that depends on the other, so the rig
 * needs no other joint for it. Abduction keeps nothing where flexion alone uses up the cone.
 *
 * @returns The rows, or `null` where the range is the same at every flexion.
 */
export function coneRows(
  { flexion, abduction, abductionFlexed, swingDeg }: IHumanJointLimits,
): readonly IAutoMovieRigRangeBy.IRow[] | null {
  if (!flexion || !abduction) return null;
  const { min, max } = abduction;
  const greatest: number = Math.max(max, abductionFlexed?.max ?? max);
  const lowest: number = Math.min(min, abductionFlexed?.min ?? min);
  const bends: readonly number[] = [
    flexion.min,
    flexion.max,
    ...(abductionFlexed ? [0, abductionFlexed.flexion] : []),
  ];
  const bound: boolean = swingDeg !== undefined && swingDeg !== null
    && bends.some((bend) => Math.max(greatest, -lowest) > beside(bend));
  if (!abductionFlexed && !bound) return null;
  if (flexion.min === flexion.max)
    return [{ at: flexion.min, least: least(flexion.min), most: most(flexion.min) }];

  // The laws bend sharply where one of them takes over from another, so each piece is sampled alone.
  const corners: readonly number[] = !bound
    ? []
    : [greatest, max, -min, -lowest].flatMap((angle) => [
        beside(angle),
        -beside(angle),
      ]);
  const ends: readonly number[] = [...new Set([...bends, ...corners])]
    .filter((bend) => bend >= flexion.min && bend <= flexion.max).sort((a, b) => a - b);
  const places: ReadonlySet<number> = new Set(
    ends.slice(1).flatMap((end, index) =>
      [least, most].flatMap((law) =>
        sampleLaw(ends[index]!, end, law, ROW_MISS).map(({ at }) => at),
      ),
    ),
  );
  return [...places].sort((a, b) => a - b).map((at) => ({
    at,
    least: least(at),
    most: most(at),
  }));

  /** The greatest angle about one axis beside an angle about the other. */
  function beside(angle: number): number {
    if (swingDeg === undefined || swingDeg === null) return 180;
    const [whole, half] = [
      M.cos(M.radians(swingDeg / 2)),
      M.cos(M.radians(angle / 2)),
    ];
    return whole >= half ? 0 : 2 * M.degrees(M.acos(whole / half));
  }
  function least(bend: number): number {
    return 0 - Math.min(-min + opened(bend) * (min - lowest), beside(bend));
  }
  function most(bend: number): number {
    return Math.min(max + opened(bend) * (greatest - max), beside(bend));
  }
  /** The share of the way to its open range that a bend gives. */
  function opened(bend: number): number {
    return abductionFlexed
      ? Math.min(1, Math.max(0, bend / abductionFlexed.flexion))
      : 0;
  }
}
