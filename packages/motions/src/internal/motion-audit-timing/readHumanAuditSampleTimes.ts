import type { IHumanAuditLattice } from "./IHumanAuditLattice";
import { prepareHumanAuditLattice } from "./prepareHumanAuditLattice";

/** Include the film end even when it falls between grid ticks. */
export function readHumanAuditSampleTimes(
  start: number,
  end: number,
  rate: number,
): number[] {
  const indexed: IHumanAuditLattice = prepareHumanAuditLattice(
    start,
    end,
    rate,
  );
  const out: number[] = [];
  for (let i: number = 0; i < indexed.length; ++i) out.push(indexed.at(i));
  return out;
}
