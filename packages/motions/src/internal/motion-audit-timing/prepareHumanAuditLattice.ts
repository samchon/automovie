import type { IHumanAuditLattice } from "./IHumanAuditLattice";

/** Index exact endpoint samples without visiting the grid. */
export function prepareHumanAuditLattice(
  start: number,
  end: number,
  rate: number,
): IHumanAuditLattice {
  if (rate <= 0) throw new Error("An audit grid needs a positive rate");
  if (end < start) throw new Error("An audit grid needs from <= to");
  const count: number = Math.floor((end - start) * rate + 1e-9);
  const endsBetweenTicks: boolean =
    start < end &&
    (count === 0 || end - (start + count / rate) > 1e-9);
  const last: number = count + Number(endsBetweenTicks);
  return {
    length: last + 1,
    at: (index: number): number =>
      index === last ? end : start + index / rate,
  };
}
