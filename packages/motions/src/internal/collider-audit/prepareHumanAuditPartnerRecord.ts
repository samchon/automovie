import { AutoMovieCoreSchedule } from "@automovie/core";

import type { IHumanAuditPartnerDirection } from "./IHumanAuditPartnerDirection";
import type { IHumanAuditPartnerRecord } from "./IHumanAuditPartnerRecord";
import { NANOMETRE } from "./auto-movie-motion-human-audit-tangle-margin/NANOMETRE";

/**
 * A directed pair's first record: due now, the nanometre a first depth must
 * pass, and its advance over the grid, whose bound is how far its two
 * segments can have moved.
 *
 * @param direction The reading's two people, the probing one first.
 * @param index The directed pair's index: the probing part times the other's
 *   part count, plus the other's part.
 * @param samples The original grid indices of the retained meeting samples.
 * @returns The record.
 */
export function prepareHumanAuditPartnerRecord(
  { from, to, relative }: Pick<IHumanAuditPartnerDirection, "from" | "to" | "relative">,
  index: number,
  samples: readonly number[],
): IHumanAuditPartnerRecord {
  const i: number = Math.floor(index / to.model.parts.length);
  const j: number = index % to.model.parts.length;
  const first: readonly Float64Array[] = from.travelled;
  const second: readonly Float64Array[] = to.travelled;
  return {
    due: 0,
    recorded: NANOMETRE,
    advance: AutoMovieCoreSchedule.prepareAdvanceGrid(
      samples.length - 1,
      (a: number, b: number): number => {
        const start: number = samples[a]!;
        const end: number = samples[b]!;
        const world: number = first[end]![i]! - first[start]![i]! +
          (second[end]![j]! - second[start]![j]!);
        // Each sum bounds the pair's change. Mixing individual minima
        // would compare points expressed in different frames.
        if (relative === undefined) return world;
        return Math.min(world, relative.from[b]![i]! - relative.from[a]![i]! +
          (relative.to[b]![j]! - relative.to[a]![j]!));
      },
    ),
  };
}
