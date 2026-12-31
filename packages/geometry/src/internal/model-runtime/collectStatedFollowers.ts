import type {
  IAutoMovieModelProducts,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";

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
  const own: readonly IRow[] | undefined = first.table?.rows;
  const driven: readonly IRow[] | undefined = second.table?.rows;
  let sign: number = 1;
  if (driven) {
    if (driven.length < 2) return null;
    for (let i: number = 1; i < driven.length; ++i)
      if (driven[i]!.at <= driven[i - 1]!.at) return null;
  } else if (own) return null;
  if (own) {
    if (own.length < 2) return null;
    sign = Math.sign(own[1]!.value - own[0]!.value);
    if (sign === 0) return null;
    for (let i: number = 1; i < own.length; ++i) {
      if (own[i]!.at <= own[i - 1]!.at) return null;
      if (sign * (own[i]!.value - own[i - 1]!.value) <= 0) return null;
    }
  }
  if (!emit) return id;

  // The sum is at least 0 where the follower touches, and at most `most` where it is farthest.
  const ratio: number = -second.factor / first.factor;
  const offset: number = coupling.range.most / first.factor;
  const bounded: boolean = Math.abs(offset) < Infinity;
  const push = {
    id, leader, reversible: false, push: true,
    ahead: (first.factor > 0) === (sign > 0) ? "greater" : "smaller",
  } as const;
  if (!driven) {
    emit({ ...push, ratio, ...(bounded && { far: { ratio, offset } }) });
    return id;
  }
  const near: readonly IRow[] = driven.map(({ at, value }) => ({ at, value: value * ratio }));
  emit({
    ...push,
    rows: placeFollower(near, own, sign),
    ...(bounded && {
      far: { rows: placeFollower(near.map(({ at, value }) => ({ at, value: value + offset })), own, sign) },
    }),
    ...(own && { moves: [own[0]!.at, own.at(-1)!.at] as const }),
  });
  return id;
}

type IRow = IAutoMovieRigCouplingSum.IRow;

/**
 * Tell where a follower stands over its leader, from what its own term has to read there.
 *
 * The follower turns a corner at each row of the leader, and where it passes a row of its own
 * table. Both get a row, so that the result is exact between them.
 *
 * @param targets What the term of the follower reads over the leader.
 * @param own The table of the follower, or none where the term reads the place itself.
 * @param sign 1 where the values of that table rise, -1 where they fall.
 */
function placeFollower(
  targets: readonly IRow[],
  own: readonly IRow[] | undefined,
  sign: number,
): IJointLaw.IRow[] {
  if (!own) return targets.map(({ at, value }) => ({ leader: at, follower: value || 0 }));
  const rows: IJointLaw.IRow[] = [];
  let reached: number = 0;
  for (const [i, to] of targets.entries()) {
    const next: number = countBefore(own, to.value, sign);
    if (i > 0) {
      const from: IRow = targets[i - 1]!;
      const rising: boolean = reached < next;
      for (let k: number = rising ? reached : reached - 1; rising ? k < next : k >= next; k += rising ? 1 : -1) {
        const leader: number = readBetween(from, to, own[k]!.value);
        if (leader > rows.at(-1)!.leader && leader < to.at) rows.push({ leader, follower: own[k]!.at || 0 });
      }
    }
    reached = next;
    const follower: number = next === 0
      ? own[0]!.at
      : next === own.length
        ? own.at(-1)!.at
        : readBetween(own[next - 1]!, own[next]!, to.value);
    rows.push({ leader: to.at, follower: follower || 0 });
  }
  return rows;
}

/** Count the rows of a table that lie before a value, along the way that its values go. */
function countBefore(rows: readonly IRow[], value: number, sign: number): number {
  let low: number = 0;
  let high: number = rows.length;
  while (low < high) {
    const mid: number = Math.floor((low + high) / 2);
    if (sign * rows[mid]!.value < sign * value) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The place between two rows at which the line through them has a value. */
function readBetween(prev: IRow, cur: IRow, target: number): number {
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
