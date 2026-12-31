/**
 * Run one calculation with and without a work observer, and stop it at several of its charges.
 *
 * A calculation that keeps the contract of its observer gives equal `plain`, `observed`
 * and `after`, leaves `live` at 0, and gives `[true, 0]` for every stop. A stop throws
 * from the first, the middle and the last charge or reservation, one after the other.
 *
 * @param calculate Runs the calculation anew on every call.
 * @throws RangeError when the calculation charges nothing.
 */
export function observeWork<Answer>(
  calculate: (work?: observeWork.IWork) => Answer,
): observeWork.IObserved<Answer> {
  const plain: Answer = calculate();
  const charged: Record<string, number> = {};
  const run = (stop: number): observeWork.IWork & { readonly seen: () => number; readonly live: () => number; readonly peak: () => number } => {
    let [seen, live, peak]: [number, number, number] = [0, 0, 0];
    const meet = (): void => {
      if (++seen === stop) throw STOP;
    };
    return {
      debit(resource, count = 1): void {
        meet();
        if (stop === 0) charged[resource] = (charged[resource] ?? 0) + count;
      },
      reserve(bytes): () => void {
        meet();
        live += bytes;
        peak = Math.max(peak, live);
        return () => {
          live -= bytes;
        };
      },
      seen: () => seen,
      live: () => live,
      peak: () => peak,
    };
  };
  const whole = run(0);
  const observed: Answer = calculate(whole);
  const count: number = whole.seen();
  if (count === 0) throw new RangeError("The calculation charges no work");
  const stops = [...new Set([1, Math.ceil(count / 2), count])].map((at): readonly [boolean, number] => {
    const work = run(at);
    let stopped: boolean = false;
    try {
      calculate(work);
    } catch (error) {
      if (error !== STOP) throw error;
      stopped = true;
    }
    return [stopped, work.live()];
  });
  return { plain, observed, after: calculate(), charged, live: whole.live(), peak: whole.peak(), stops };
}

export namespace observeWork {
  /** What a metered calculation is given, as `IAutoMovieWorkObserver` states it. */
  export interface IWork {
    readonly debit: (
      resource: "operations" | "traversed" | "dependencies" | "attempts" | "renewals" | "boundaries",
      count?: number,
    ) => void;
    readonly reserve: (bytes: number) => () => void;
  }

  /** The answers and what was charged for them. */
  export interface IObserved<Answer> {
    /** Without an observer, before any other run. */
    readonly plain: Answer;

    /** With an observer that lets it finish. */
    readonly observed: Answer;

    /** Without an observer, after the stopped runs. */
    readonly after: Answer;

    /** Sum of the charges of the finished run by resource. */
    readonly charged: Readonly<Record<string, number>>;

    /** Bytes still reserved behind the finished run. */
    readonly live: number;

    /** Most bytes that were reserved at once. */
    readonly peak: number;

    /** Of each stop, whether the calculation threw it and the bytes still reserved behind it. */
    readonly stops: readonly (readonly [stopped: boolean, live: number])[];
  }
}

const STOP: Error = new Error("The observer allows no more work");
