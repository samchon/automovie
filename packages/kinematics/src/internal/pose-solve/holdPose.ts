import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { prepareBalance } from "./prepareBalance";

/**
 * Find what holds a pose back that meets all of its rows.
 *
 * At rest the slope of the cost is balanced by loads of the rows and by the bounds of the
 * unknowns. All that stand at a bound are taken first, and the one that pulls most to the
 * wrong side is left out until none does.
 */
export function holdPose(
  { freedoms }: Pick<IPoseProblem, "freedoms">,
  { rows, ease, box }: IPoseState,
): IPoseHold {
  const count: number = freedoms.length;
  const { bends, weights, offsets } = ease;
  const slope: Float64Array = weights.map(
    (weight: number, unknown: number): number => weight * offsets[unknown]!,
  );
  const own: readonly Omit<IPoseHold.IHeldRow, "presses" | "load">[] = rows.flat().flatMap(
    (
      row: IPoseRow,
    ): readonly Omit<IPoseHold.IHeldRow, "presses" | "load">[] => {
      const { change, lower, upper, limit } = row;
      if (lower === upper) return [{ row, limit, change, side: 0 }];
      if (Math.abs(upper) <= AT_BOUND) return [{ row, limit, change, side: 1 }];
      return Math.abs(lower) <= AT_BOUND
        ? [{ row, limit, change, side: -1 }]
        : [];
    },
  );
  const joined: readonly Omit<IPoseHold.IHeldRow, "presses" | "load">[] = box.lines.filter((
    { room },
  ) => room <= AT_LIMIT).map(
    ({ terms, limit }) => {
      const change: Float64Array = new Float64Array(count);
      for (const [unknown, share] of terms)
        change[unknown] = change[unknown]! + share;
      return { row: null, limit, change, side: 1 };
    },
  );
  const held = [...own, ...joined];
  const at = (room: Float64Array): Uint8Array => Uint8Array.from(
    freedoms,
    ({ width }, unknown: number): number => (Math.abs(room[unknown]!) <= AT_LIMIT * width
      ? 1
      : 0),
  );
  const [atLeast, atMost] = [at(box.least), at(box.most)];

  const size: number = Math.sqrt(
    slope.reduce(
      (sum: number, pull: number, unknown: number): number => sum + (pull * pull) / bends[unknown]!,
      0,
    ),
  );
  const presses: boolean[] = held.map((): boolean => true);
  const pressed: Int8Array = Int8Array.from(freedoms, (
    _: IPoseProblem.IFreedom,
    unknown: number,
  ): number => {
    if (atLeast[unknown] === 0) return atMost[unknown]!;
    // Between two equal bounds the slope itself tells which one holds it.
    return atMost[unknown] === 1 && slope[unknown]! < 0 ? 1 : -1;
  });
  const loads: Float64Array = new Float64Array(held.length);
  for (let left: number = held.length + count; left >= 0; --left) {
    const places: readonly number[] = [...held.keys()].filter(
      (index: number): boolean => presses[index]!,
    );
    const free: Uint8Array = Uint8Array.from(
      pressed,
      (side: number): number => (side === 0 ? 1 : 0),
    );
    const changes: readonly Float64Array[] = places.map(
      (index: number): Float64Array => held[index]!.change,
    );
    const eased: Float64Array = slope.map(
      (pull: number, unknown: number): number => (free[unknown] === 1
        ? pull / bends[unknown]!
        : 0),
    );
    const answer: Float64Array = prepareBalance(changes, bends, free).load(
      Float64Array.from(changes, (change: Float64Array): number =>
        change.reduce(
          (sum: number, share: number, unknown: number): number => sum + share * eased[unknown]!,
          0,
        ),
      ),
    );
    loads.fill(0);
    places.forEach((index: number, place: number): void => {
      loads[index] = answer[place]!;
    });

    // Every pull is counted against the cost of the unknowns, so rows and bounds compare.
    let [worst, wrong]: [number, number] = [-1, PRESSES * size];
    places.forEach((index: number): void => {
      const { side, change } = held[index]!;
      if (side === 0) return;
      const pull: number = side * loads[index]! * Math.sqrt(change.reduce((
        sum: number,
        share: number,
        unknown: number,
      ): number => sum + (free[unknown] === 1 ? (share * share) / bends[unknown]! : 0), 0));
      // A load of no size holds nothing back either.
      if (pull > wrong || (worst < 0 && pull >= -PRESSES * size))
        [worst, wrong] = [index, Math.max(pull, wrong)];
    });
    pressed.forEach((side: number, unknown: number): void => {
      // One that has no room at all stays where it is, whatever pulls at it.
      if (side === 0 || (atLeast[unknown] === 1 && atMost[unknown] === 1))
        return;
      const wanted: number = held.reduce((
        sum: number,
        { change },
        index: number,
      ): number => sum + loads[index]! * change[unknown]!, 0) - slope[unknown]!;
      const pull: number = (-side * wanted) / Math.sqrt(bends[unknown]!);
      if (pull > wrong || (worst < 0 && pull >= -PRESSES * size))
        [worst, wrong] = [held.length + unknown, Math.max(pull, wrong)];
    });
    if (worst < 0) break;
    if (worst < held.length) {
      presses[worst] = false;
      loads[worst] = 0;
    } else pressed[worst - held.length] = 0;
  }
  return {
    rows: held.map(
      (one, index: number): IPoseHold.IHeldRow => ({
        ...one,
        presses: presses[index]!,
        load: loads[index]!,
      }),
    ),
    pressed,
    atLeast,
    atMost,
  };
}

/** Tolerances from a bound within which a row stands at it. */
const AT_BOUND: number = 0.1;

/** Part of the width of an unknown, and of a line, within which it stands at its bound. */
const AT_LIMIT: number = 1e-6;

/** Part of the whole pull below which nothing presses. */
const PRESSES: number = 1e-6;
