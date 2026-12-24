import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Tell how many seconds surely lie between two moments before any second is known.
 *
 * What the author fixed, the least durations and the begins and ends of statements form
 * steps, and the longest chain of steps from one moment to the other is the answer. It is
 * negative infinity where no chain leads there.
 *
 * @returns A reader. It searches once for each earlier moment and keeps what it found.
 */
export function momentBounds(
  { moments, durations, statements }: IAutoMovieResolvedStaging,
): (
  from: number,
  to: number,
) => number {
  const steps: readonly IStep[][] = moments.map(
    (_, moment: number): IStep[] => (moment === 0 ? [] : [{ to: 1, least: 0 }]),
  );
  for (let moment: number = 1; moment < moments.length; ++moment)
    steps[0]!.push({ to: moment, least: 0 });
  for (const { from, to, least } of durations)
    if (least > -Infinity) steps[from]!.push({ to, least });
  for (const { from, to } of statements)
    if (from >= 0 && from !== to) steps[from]!.push({ to, least: 0 });
  const fixed: readonly number[] = [...moments.keys()]
    .filter((moment: number): boolean => moments[moment]!.second !== null)
    .sort((a: number, b: number): number => moments[a]!.second! - moments[b]!.second!);
  for (const [index, to] of fixed.slice(1).entries()) {
    const least: number = moments[to]!.second! -
      moments[fixed[index]!]!.second!;
    steps[fixed[index]!]!.push({ to, least });
    steps[to]!.push({ to: fixed[index]!, least: -least });
  }

  const known: Map<number, Float64Array> = new Map();
  const search = (from: number): Float64Array => {
    const least: Float64Array = new Float64Array(moments.length).fill(
      -Infinity,
    );
    least[from] = 0;
    let open: Set<number> = new Set([from]);
    // Bounds that contradict each other would grow for ever, and no chain has more steps than moments.
    for (
      let round: number = 0;
      open.size > 0 && round < moments.length;
      ++round
    ) {
      const next: Set<number> = new Set();
      for (const moment of open)
        for (const step of steps[moment]!)
          if (least[moment]! + step.least > least[step.to]!) {
            least[step.to] = least[moment]! + step.least;
            next.add(step.to);
          }
      open = next;
    }
    return least;
  };
  const read = (from: number, to: number): number => {
    const found: Float64Array = known.get(from) ?? search(from);
    known.set(from, found);
    return found[to]!;
  };
  // A share of the time between two moments lies between them when their order is known.
  for (const [moment, { between, shift }] of moments.entries()) {
    if (
      between === null ||
      shift !== 0 ||
      between.share < 0 ||
      between.share > 1
    )
      continue;
    const least: number = read(between.from, between.to);
    if (least < 0) continue;
    steps[between.from]!.push({ to: moment, least: between.share * least });
    steps[moment]!.push({ to: between.to, least: (1 - between.share) * least });
    known.clear();
  }
  return read;
}

interface IStep {
  readonly to: number;
  readonly least: number;
}
