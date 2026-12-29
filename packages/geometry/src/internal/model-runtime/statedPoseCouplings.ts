import type {
  IAutoMovieModelProducts,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";

/**
 * Read additional single-axis pose couplings from `statedRig.couplings` that
 * `modelCouplings` leaves in the stated rig: channel-driven `#follows` tables,
 * repeating travel tables, one-way ratchet tables, and monotone two-term push
 * inequalities (`pushedBy`).
 */
export function statedPoseCouplings(
  joints: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[],
  statedRig: IAutoMovieModelProducts.IStatedRig | null | undefined,
  existing: ReadonlySet<string>,
): readonly IStatedPoseCoupling[] {
  const couplings: readonly IAutoMovieRigCoupling[] | undefined =
    statedRig?.couplings;
  if (!couplings?.length) return [];
  const coords: Set<string> = new Set();
  for (const joint of joints) if (joint.axes.length === 1) coords.add(joint.id);
  for (const channel of statedRig?.channels ?? []) coords.add(channel.id);

  const found: Map<string, IStatedPoseCoupling> = new Map();
  for (const coupling of couplings) {
    if (coupling.type === "table") {
      if (coupling.while || coupling.at) continue;
      if (
        coupling.follower.axis !== undefined ||
        coupling.leader.axis !== undefined
      )
        continue;
      const id: string = coupling.follower.of;
      const leader: string = coupling.leader.of;
      if (
        id === leader ||
        existing.has(id) ||
        found.has(id) ||
        !coords.has(id) ||
        !coords.has(leader)
      )
        continue;
      if (!isRisingLeader(coupling.rows)) continue;
      found.set(id, {
        id,
        leader,
        reversible: false,
        rows: coupling.rows,
        ...(coupling.repeats ? { repeats: true } : {}),
        ...(coupling.oneWay
          ? {
              oneWay: coupling.oneWay.toward,
              ...(coupling.oneWay.pitch !== undefined && coupling.oneWay.pitch > 0
                ? { pitch: coupling.oneWay.pitch }
                : {}),
            }
          : {}),
      });
      continue;
    }
    if (coupling.type === "sum") {
      if (coupling.while || coupling.at) continue;
      const pushed: IStatedPoseCoupling | null = readPushSum(
        coupling,
        coords,
        existing,
        found,
      );
      if (pushed) found.set(pushed.id, pushed);
    }
  }
  return [...found.values()];
}

function isRisingLeader(rows: readonly IJointLaw.IRow[]): boolean {
  if (rows.length < 2) return false;
  for (let i: number = 1; i < rows.length; ++i)
    if (!(rows[i]!.leader > rows[i - 1]!.leader)) return false;
  return true;
}

function readPushSum(
  coupling: IAutoMovieRigCouplingSum,
  coords: ReadonlySet<string>,
  existing: ReadonlySet<string>,
  found: ReadonlyMap<string, IStatedPoseCoupling>,
): IStatedPoseCoupling | null {
  if (coupling.oneWay || coupling.terms.length !== 2) return null;
  if (coupling.range.least !== 0 || !(coupling.range.most > 0)) return null;
  const first = coupling.terms[0]!;
  const second = coupling.terms[1]!;
  if (
    first.coordinate.axis !== undefined ||
    second.coordinate.axis !== undefined ||
    first.times !== undefined ||
    second.times !== undefined ||
    first.table?.repeats ||
    second.table?.repeats
  )
    return null;
  if (first.factor === 0 || second.factor === 0) return null;
  if (first.factor * second.factor >= 0) return null;
  const id: string = first.coordinate.of;
  const leader: string = second.coordinate.of;
  if (
    id === leader ||
    existing.has(id) ||
    found.has(id) ||
    !coords.has(id) ||
    !coords.has(leader)
  )
    return null;
  const ratio: number = -second.factor / first.factor;
  if (!first.table) {
    if (!second.table)
      return { id, leader, reversible: false, push: true, ratio };
    const rows: IJointLaw.IRow[] = second.table.rows.map(({ at, value }) => ({
      leader: at,
      follower: value * ratio || 0,
    }));
    return isRisingLeader(rows)
      ? { id, leader, reversible: false, push: true, rows }
      : null;
  }
  if (!second.table) return null;
  const firstRows = first.table.rows;
  const secondRows = second.table.rows;
  if (firstRows.length < 2 || secondRows.length < 2) return null;
  const sign: number = Math.sign(firstRows[1]!.value - firstRows[0]!.value);
  if (sign === 0) return null;
  for (let i: number = 1; i < firstRows.length; ++i) {
    if (!(firstRows[i]!.at > firstRows[i - 1]!.at)) return null;
    if (sign * (firstRows[i]!.value - firstRows[i - 1]!.value) <= 0)
      return null;
  }
  const rows: IJointLaw.IRow[] = [];
  for (const { at, value } of secondRows) {
    const target: number = value * ratio;
    const inverted: number = invertMonotoneTable(firstRows, target, sign);
    rows.push({ leader: at, follower: inverted || 0 });
  }
  return isRisingLeader(rows)
    ? { id, leader, reversible: false, push: true, rows }
    : null;
}

function invertMonotoneTable(
  rows: readonly { readonly at: number; readonly value: number }[],
  target: number,
  sign: number,
): number {
  const last: number = rows.length - 1;
  if (sign * (target - rows[0]!.value) <= 0) return rows[0]!.at;
  if (sign * (target - rows[last]!.value) >= 0) return rows[last]!.at;
  for (let i: number = 1; i <= last; ++i) {
    const prev = rows[i - 1]!;
    const cur = rows[i]!;
    if (sign * (target - cur.value) <= 0) {
      const span: number = cur.value - prev.value;
      if (span === 0) return prev.at;
      return prev.at + ((target - prev.value) / span) * (cur.at - prev.at);
    }
  }
  return rows[last]!.at;
}
