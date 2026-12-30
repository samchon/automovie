/**
 * Solve a coordinate that goes through one key in each second, from the equations of the steps and not by the engine.
 *
 * The step `S` has three pieces of constant third derivative, is fastest in its middle and has the first bend `a` at
 * which the square of that derivative is least, `4a² - 3.5a + 0.5 = 0`. The movement to key `k` begins 0.2 s before key
 * `k - 1`, meets its own at the share `u` and gives `S(u x) / S(u)` of its size at the part `x` of its time. All sizes
 * together meet every key. So each earlier size gives way by `e / (1 - e) = 0.0324` of the change behind it, where
 * `e = S(1/6)` is what a movement has done when it begins to be alone.
 *
 * Where the coordinate turns back it rests at the key, so `u` or the lead follow from the sizes on both sides, and what is
 * left of the speed goes to a second term that runs on behind the key. There a change goes farther, in both directions.
 *
 * @param keys The value at each second from 0 on, no two neighbours alike.
 * @returns The value at a second.
 */
export function solveSteps(keys: readonly number[]): (second: number) => number {
  const count: number = keys.length - 1;
  const ways: readonly number[] = keys.slice(1).map((value, k) => value - keys[k]!);
  const begins: number[] = ways.map((_, k) => (k === 0 ? 0 : k - LEAD));
  const shares: number[] = ways.map(() => 1);
  const turns: readonly boolean[] = ways.map((way, k) => k + 1 < count && way * ways[k + 1]! < 0);
  const lasts = (k: number): number => k + 1 - begins[k]!;
  const move: ITerm = {
    value: (k, second) => step((shares[k]! * (second - begins[k]!)) / lasts(k)) / step(shares[k]!),
    rate: (k, second) => (speed((shares[k]! * (second - begins[k]!)) / lasts(k)) * shares[k]!) / lasts(k) / step(shares[k]!),
  };
  // Corrections are symmetric around the turn and finish by the next key.
  // The lead extends the approach, but adjacent keys are one second apart.
  const halfWidth = (k: number): number => Math.min(lasts(k), 1);
  /** It changes the speed at the key and not the value: a step that is half done there less one that is over. */
  const change: ITerm = {
    value: (k, second) => {
      const part: number = 1 + (second - (k + 1)) / halfWidth(k);
      return (halfWidth(k) * (2 * step(part / 2) - step(part))) / speed(1 / 2);
    },
    rate: (k, second) => {
      const part: number = 1 + (second - (k + 1)) / halfWidth(k);
      return (speed(part / 2) - speed(part)) / speed(1 / 2);
    },
  };

  let terms: readonly IUnknown[] = ways.map((_, k) => ({ k, term: move }));
  let sizes: readonly number[] = ways;
  for (let round: number = 0; round < 2; ++round) {
    const plain: readonly number[] = terms.flatMap(({ term }, index) => (term === move ? [sizes[index]!] : []));
    for (const [k, isTurn] of turns.entries()) {
      if (!isTurn) continue;
      const seconds: number = lasts(k);
      const least: number = Math.max(1 - BEND, seconds / (seconds + (1 - LEAD) / 2));
      const leaving = (share: number): number => (Math.abs(plain[k]!) * speed(share) * share) / step(share) / seconds;
      const coming = (lead: number): number => {
        const whole: number = (1 + lead) / shares[k + 1]!;
        return (Math.abs(plain[k + 1]!) * speed(lead / whole)) / step(shares[k + 1]!) / whole;
      };
      const isWeak: boolean = coming(LEAD) <= leaving(least);
      shares[k] = isWeak ? halve((share) => leaving(share) > coming(LEAD), least, 1) : least;
      begins[k + 1] = k + 1 - (isWeak ? LEAD : halve((lead) => coming(lead) < leaving(least), 0, LEAD));
    }
    terms = ways.flatMap((_, k) => [{ k, term: move }, ...(turns[k] ? [{ k, term: change }] : [])]);
    const rows: number[][] = ways.flatMap((way, k) => [
      [...terms.map((one) => one.term.value(one.k, k + 1) - one.term.value(one.k, k)), way],
      ...(turns[k] ? [[...terms.map((one) => one.term.rate(one.k, k + 1)), 0]] : []),
    ]);
    sizes = eliminate(rows);
  }
  return (second) => terms.reduce((sum, { k, term }, index) => sum + sizes[index]! * term.value(k, second), keys[0]!);
}

/** Seconds by which a movement begins before the key ahead of it is met, the overlap that nobody states. */
const LEAD: number = 0.2;

const BEND: number = (3.5 - Math.sqrt(4.25)) / 8;

/** The third derivative up to the first bend, and between both bends. */
const [FIRST, SECOND]: readonly [number, number] = [6 / (BEND * (1 - BEND)), -6 / ((1 - BEND) * (1 / 2 - BEND))];

interface ITerm {
  readonly value: (k: number, second: number) => number;
  readonly rate: (k: number, second: number) => number;
}
interface IUnknown {
  readonly k: number;
  readonly term: ITerm;
}

function step(part: number): number {
  if (part <= 0) return 0;
  if (part >= 1) return 1;
  if (part > 1 / 2) return 1 - step(1 - part);
  if (part <= BEND) return (FIRST * part * part * part) / 6;
  const rest: number = part - BEND;
  return FIRST * ((BEND * BEND * BEND) / 6 + (BEND ** 2 * rest) / 2 + (BEND * rest ** 2) / 2) + (SECOND * rest * rest * rest) / 6;
}

function speed(part: number): number {
  if (part <= 0 || part >= 1) return 0;
  if (part > 1 / 2) return speed(1 - part);
  if (part <= BEND) return (FIRST * part ** 2) / 2;
  const rest: number = part - BEND;
  return FIRST * (BEND ** 2 / 2 + BEND * rest) + (SECOND * rest ** 2) / 2;
}

/** The place at which something stops to hold. */
function halve(holds: (at: number) => boolean, from: number, to: number): number {
  let [low, high]: [number, number] = [from, to];
  for (let i: number = 0; i < 60; ++i) {
    const middle: number = (low + high) / 2;
    if (holds(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The unknowns of equations whose last number is their right side. */
function eliminate(rows: number[][]): readonly number[] {
  for (let column: number = 0; column < rows.length; ++column) {
    let pivot: number = column;
    for (let row: number = column; row < rows.length; ++row)
      if (Math.abs(rows[row]![column]!) > Math.abs(rows[pivot]![column]!)) pivot = row;
    [rows[column], rows[pivot]] = [rows[pivot]!, rows[column]!];
    for (const [row, own] of rows.entries()) {
      if (row === column) continue;
      const factor: number = own[column]! / rows[column]![column]!;
      rows[row] = own.map((value, c) => value - factor * rows[column]![c]!);
    }
  }
  return rows.map((row, index) => row.at(-1)! / row[index]!);
}
