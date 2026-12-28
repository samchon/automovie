import type { IHumanHairRowDraft } from "./IHumanHairRowDraft";
import { prepareHumanHairQueue } from "./prepareHumanHairQueue";

/** The row that repairs best what lies between two kept rows. */
interface ISplit {
  readonly draft: number;
  readonly low: number;
  readonly at: number;
  readonly high: number;

  /** Squared error that the row repairs, at most that of the rows before it. */
  readonly error: number;
}

/**
 * Give each strip its least rows, then put a row where any strip errs most until the
 * vertices are spent.
 *
 * What lies between two rows is searched only once both are kept, and a row never repairs
 * more than those before it. So the rows are those of a full ranking.
 *
 * @param drafts Strips, whose rows are added to and then stand in order.
 * @param least Rows of every strip.
 * @param left Vertices for the rows beyond those.
 */
export function chooseHumanHairRows(
  drafts: readonly IHumanHairRowDraft[],
  least: number,
  left: number,
): void {
  const worst = prepareHumanHairQueue<ISplit>((a, b) =>
    first(a, b, a.error * drafts[a.draft]!.weight, b.error * drafts[b.draft]!.weight));
  drafts.forEach((strip: IHumanHairRowDraft, draft: number): void => {
    const own = prepareHumanHairQueue<ISplit>((a, b) => first(a, b, a.error, b.error));
    search(strip, draft, 0, strip.along.length - 1, Infinity, own.push);
    while (strip.rows.length < least) {
      const split: ISplit | undefined = own.pop();
      if (split === undefined) break;
      keep(split, own.push);
    }
    for (let split: ISplit | undefined = own.pop(); split !== undefined; split = own.pop()) worst.push(split);
  });
  while (left >= 2) {
    const split: ISplit | undefined = worst.pop();
    if (split === undefined || split.error * drafts[split.draft]!.weight < 1e-9) break;
    // The strip gets no later row either, since the vertices only become fewer.
    if (left < drafts[split.draft]!.columns) continue;
    keep(split, worst.push);
    left -= drafts[split.draft]!.columns;
  }
  for (const { rows } of drafts) rows.sort((a: number, b: number): number => a - b);

  function keep({ draft, low, at, high, error }: ISplit, push: (split: ISplit) => void): void {
    const strip: IHumanHairRowDraft = drafts[draft]!;
    strip.rows.push(at);
    search(strip, draft, low, at, error, push);
    search(strip, draft, at, high, error, push);
  }
}

/** Greater errors first, equal ones in the order of the strips and down each. */
function first(a: ISplit, b: ISplit, errorOfA: number, errorOfB: number): boolean {
  return errorOfA > errorOfB || errorOfA === errorOfB &&
    (a.draft < b.draft || a.draft === b.draft && a.low < b.low);
}

function search(
  { rails, along, columns }: IHumanHairRowDraft,
  draft: number,
  low: number,
  high: number,
  bound: number,
  push: (split: ISplit) => void,
): void {
  if (high <= low + 1) return;
  const size: number = 3 * columns;
  let error: number = -1;
  let at: number = low + 1;
  let off: number = Infinity;
  for (let j: number = low + 1; j < high; ++j) {
    const t: number = (along[j]! - along[low]!) / (along[high]! - along[low]! || 1);
    // A straight lock needs rows too, or it could not bend with its hair.
    const spacing: number = Math.max(0, (j - low) * (high - j) - 4) / 5;
    for (let rail: number = 0; rail < size; rail += 3) {
      let sum: number = 1e-6 * (spacing * spacing);
      for (let i: number = rail; i < rail + 3; ++i) {
        const delta: number = rails[j * size + i]! - rails[low * size + i]! * (1 - t) - rails[high * size + i]! * t;
        sum += delta * delta;
      }
      if (sum > error || sum === error && Math.abs(t - 0.5) < off) {
        error = sum;
        at = j;
        off = Math.abs(t - 0.5);
      }
    }
  }
  push({ draft, low, at, high, error: Math.min(bound, error) });
}
