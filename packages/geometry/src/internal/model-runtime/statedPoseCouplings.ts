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
  const result: IStatedPoseCoupling[] = [];
  if (statedRig?.couplings?.length)
    collectStatedFollowers(joints, statedRig, new Set(existing), (law) => result.push(law));
  return result;
}

/** Count the same accepted followers without constructing unused inverse tables. */
export function collectStatedFollowers(
  joints: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[],
  statedRig: IAutoMovieModelProducts.IStatedRig | null | undefined,
  led: Set<string>,
  emit?: (law: IStatedPoseCoupling) => void,
): void {
  const couplings: readonly IAutoMovieRigCoupling[] | undefined =
    statedRig?.couplings;
  if (!couplings?.length) return;
  const coords: Set<string> = new Set();
  for (const joint of joints) if (joint.axes.length === 1) coords.add(joint.id);
  for (const channel of statedRig?.channels ?? []) coords.add(channel.id);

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
        led.has(id) ||
        !coords.has(id) ||
        !coords.has(leader)
      )
        continue;
      if (!isRisingLeader(coupling.rows)) continue;
      led.add(id);
      emit?.({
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
      const follower = readPushSum(coupling, coords, led, emit);
      if (follower !== null) led.add(follower);
    }
  }
}

function isRisingLeader(rows: readonly IJointLaw.IRow[]): boolean {
  if (rows.length < 2) return false;
  for (let i: number = 1; i < rows.length; ++i)
    if (rows[i]!.leader <= rows[i - 1]!.leader) return false;
  return true;
}

function readPushSum(
  coupling: IAutoMovieRigCouplingSum,
  coords: ReadonlySet<string>,
  led: ReadonlySet<string>,
  emit: ((law: IStatedPoseCoupling) => void) | undefined,
): string | null {
  if (coupling.oneWay || coupling.terms.length !== 2) return null;
  if (coupling.range.least !== 0 || coupling.range.most <= 0) return null;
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
  if (
    (first.count && !(Number.isSafeInteger(first.factor) && first.factor > 0)) ||
    (second.count && !(Number.isSafeInteger(second.factor) && second.factor > 0))
  )
    return null;
  if ((first.factor < 0) === (second.factor < 0)) return null;
  const id: string = first.coordinate.of;
  const leader: string = second.coordinate.of;
  if (
    id === leader ||
    led.has(id) ||
    !coords.has(id) ||
    !coords.has(leader)
  )
    return null;
  if (!second.table) {
    if (first.table) return null;
    emit?.({ id, leader, reversible: false, push: true, ratio: -second.factor / first.factor });
    return id;
  }
  const secondRows = second.table.rows;
  if (secondRows.length < 2) return null;
  for (let i = 1; i < secondRows.length; ++i)
    if (secondRows[i]!.at <= secondRows[i - 1]!.at) return null;
  if (!first.table) {
    if (emit) {
      const ratio = -second.factor / first.factor;
      const rows = secondRows.map(({ at, value }) => ({ leader: at, follower: value * ratio || 0 }));
      emit({ id, leader, reversible: false, push: true, rows });
    }
    return id;
  }
  const firstRows = first.table.rows;
  if (firstRows.length < 2) return null;
  const sign: number = Math.sign(firstRows[1]!.value - firstRows[0]!.value);
  if (sign === 0) return null;
  for (let i: number = 1; i < firstRows.length; ++i) {
    if (firstRows[i]!.at <= firstRows[i - 1]!.at) return null;
    if (sign * (firstRows[i]!.value - firstRows[i - 1]!.value) <= 0)
      return null;
  }
  if (!emit) return id;
  const ratio = -second.factor / first.factor;
  const rows: IJointLaw.IRow[] = [];
  for (const { at, value } of secondRows) {
    const target: number = value * ratio;
    const inverted: number = invertMonotoneTable(firstRows, target, sign);
    rows.push({ leader: at, follower: inverted || 0 });
  }
  emit({ id, leader, reversible: false, push: true, rows });
  return id;
}

function invertMonotoneTable(
  rows: readonly { readonly at: number; readonly value: number }[],
  target: number,
  sign: number,
): number {
  const last: number = rows.length - 1;
  if (sign * (target - rows[0]!.value) <= 0) return rows[0]!.at;
  if (sign * (target - rows[last]!.value) >= 0) return rows[last]!.at;
  let low = 0;
  let high = last;
  while (high - low > 1) {
    const mid = low + Math.floor((high - low) / 2);
    if (sign * (target - rows[mid]!.value) <= 0) high = mid;
    else low = mid;
  }
  const prev = rows[low]!;
  const cur = rows[high]!;
  if (target === cur.value) return cur.at;
  const span = cur.value - prev.value;
  // Subtract after halving only when opposite extremes overflow the span.
  const share = Math.abs(span) === Infinity
    ? (target / 2 - prev.value / 2) / (cur.value / 2 - prev.value / 2)
    : (target - prev.value) / span;
  const travel = cur.at - prev.at;
  return travel === Infinity
    ? (1 - share) * prev.at + share * cur.at
    : prev.at + share * travel;
}
