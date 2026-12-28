import type { IProvenSeam } from "./IProvenSeam";
import { partRingKey } from "./partRingKey";

/**
 * Choose the phases at which every ring of joined parts has its corners.
 *
 * The columns of a loft run from its one end to the other, so what a seam needs at one end
 * stands at the other end too, and passes on through the next seam. All rings that seams
 * connect therefore take the corners of all of them, each at its own phases.
 *
 * @returns The phases of each ring by its key, and the seams that close a round on which the
 *   corners do not come back to themselves. These are left out.
 */
export function sharePartRings(seams: readonly IProvenSeam[]): {
  readonly phases: ReadonlyMap<string, readonly number[]>;
  readonly twisted: ReadonlySet<IProvenSeam>;
} {
  const steps: Map<string, IStep[]> = new Map();
  for (const seam of seams)
    for (const [i, from] of seam.ends.entries()) {
      const key: string = partRingKey(from.boundary);
      const to: IProvenSeam.IEnd = seam.ends[1 - i]!;
      const row: IStep = { seam, from, to, key: partRingKey(to.boundary), before: key };
      const rows: IStep[] | undefined = steps.get(key);
      if (rows) rows.push(row);
      else steps.set(key, [row]);
    }

  const phases: Map<string, readonly number[]> = new Map();
  const twisted: Set<IProvenSeam> = new Set();
  for (const root of steps.keys()) {
    if (phases.has(root)) continue;
    const seen: Set<string> = new Set([root]);
    const used: Set<IProvenSeam> = new Set();
    const tree: IStep[] = [];
    const closing: IStep[] = [];
    for (const key of seen)
      for (const step of steps.get(key)!) {
        if (used.has(step.seam)) continue;
        used.add(step.seam);
        if (seen.has(step.key)) closing.push(step);
        else {
          seen.add(step.key);
          tree.push(step);
        }
      }

    // Every ring hands its corners toward the first one, which then hands all of them back.
    const corners: Map<string, ICorners> = new Map(
      [...seen].map((key) => [key, { starts: [], between: [] }]),
    );
    const enter = (key: string, { starts, between }: Pick<IProvenSeam.IEnd, "starts" | "between">): void => {
      const own: ICorners = corners.get(key)!;
      own.starts.push(...starts);
      own.between.push(...between);
    };
    for (const { from, to, key, before } of [...tree].reverse()) {
      const { starts, between }: ICorners = corners.get(key)!;
      enter(before, from);
      enter(before, { starts: starts.map(to.meet), between: between.map(to.meet) });
    }
    if (tree.length === 0) enter(root, closing[0]!.from);
    phases.set(root, thin(corners.get(root)!));
    for (const { from, key, before } of tree)
      phases.set(key, phases.get(before)!.map(from.meet).sort(ascending));
    for (const { seam, from, key, before } of closing)
      if (!lieOnEachOther(phases.get(before)!.map(from.meet).sort(ascending), phases.get(key)!))
        twisted.add(seam);
  }
  return { phases, twisted };
}

/** A seam on the way from one ring to another. */
interface IStep {
  readonly seam: IProvenSeam;
  readonly from: IProvenSeam.IEnd;
  readonly to: IProvenSeam.IEnd;
  /** The ring that the step leads to. */
  readonly key: string;
  /** The ring that it starts from. */
  readonly before: string;
}

interface ICorners {
  readonly starts: number[];
  readonly between: number[];
}

/** Turns between two corners of a ring, below which one of them draws nothing more. */
const SPACING: number = 1 / 4096;

/** Turns within which two phases are the same place. */
const SAME: number = 1e-9;

/** Turns by which the corners of a round may miss each other where it closes. */
const CLOSES: number = 1e-6;

/** Every start of a span, and between two of them the corners that stand apart. */
function thin({ starts, between }: ICorners): readonly number[] {
  const fixed: readonly number[] = apart([...starts].sort(ascending), SAME);
  const loose: readonly number[] = [...between].sort(ascending);
  const kept: number[] = [];
  let next: number = 0;
  const wrap: number = fixed.at(-1) ?? (loose.length > 0 ? loose[loose.length - 1]! : 0);
  for (const phase of loose) {
    for (; next < fixed.length && fixed[next]! <= phase; ++next) kept.push(fixed[next]!);
    const last: number = kept.at(-1) ?? wrap - 1;
    const following: number = fixed[next] ?? (fixed[0] ?? Infinity) + 1;
    if (phase - last >= SPACING && following - phase >= SPACING) kept.push(phase);
  }
  kept.push(...fixed.slice(next));
  return kept;
}

/** Leave out each phase that is the same as the one before it, also over the end of the turn. */
function apart(sorted: readonly number[], least: number): readonly number[] {
  const kept: number[] = [];
  for (const phase of sorted)
    if (phase - (kept.at(-1) ?? -Infinity) > least) kept.push(phase);
  if (kept.length > 1 && kept[0]! + 1 - kept.at(-1)! <= least) kept.pop();
  return kept;
}

/** Whether two sorted lists of phases name the same places of a ring. */
function lieOnEachOther(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const off = (one: number, other: number): number => {
    const way: number = Math.abs(one - other);
    return Math.min(way, 1 - way);
  };
  const start: number = b.findIndex((phase) => off(phase, a[0]!) <= CLOSES);
  return start >= 0 && a.every((phase, i) => off(phase, b[(start + i) % b.length]!) <= CLOSES);
}

function ascending(a: number, b: number): number {
  return a - b;
}
