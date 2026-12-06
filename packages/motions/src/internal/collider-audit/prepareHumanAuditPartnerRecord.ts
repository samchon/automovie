import { AutoMovieEngineSchedule } from "@automovie/engine";

import { NANOMETRE } from "./auto-movie-motion-human-audit-tangle-margin/NANOMETRE";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IHumanAuditPartnerRecord } from "./IHumanAuditPartnerRecord";

/**
 * A directed pair's first record: due now, the nanometre a first depth must
 * pass, and its advance over the grid, whose bound is how far its two
 * segments can have moved.
 *
 * @param direction The reading's two people, the probing one first.
 * @param index The directed pair's index: the probing part times the other's
 *   part count, plus the other's part.
 * @param samples The number of audit samples.
 * @returns The record.
 */
export function prepareHumanAuditPartnerRecord(
  { from, to }: { from: IHumanAuditPartnerPlaced; to: IHumanAuditPartnerPlaced },
  index: number,
  samples: number,
): IHumanAuditPartnerRecord {
  const i: number = Math.floor(index / to.model.parts.length);
  const j: number = index % to.model.parts.length;
  return {
    due: 0,
    recorded: NANOMETRE,
    advance: AutoMovieEngineSchedule.prepareAdvanceGrid(
      samples - 1,
      (a: number, b: number): number =>
        from.travelled[b]![i]! -
        from.travelled[a]![i]! +
        (to.travelled[b]![j]! - to.travelled[a]![j]!),
    ),
  };
}
