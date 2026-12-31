import type { IMotionKey } from "./IMotionKey";
import type { IMotionKeyAsk } from "./IMotionKeyAsk";
import { chooseMotionKeys } from "./chooseMotionKeys";

/**
 * Select a motion's keys while several values are solved at once.
 *
 * The keys are those of `selectMotionKeys`, whatever the number of lanes and
 * whichever value arrives first: the choice still takes one value at a time.
 * The lanes that the asked value leaves free solve the poses it will likely ask
 * for next. A value solved early that nothing asks for is dropped.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param solve The value at a pose, or at a fraction of the way to the next.
 * `needed` resolves once the choice asks for the pose, and never for a pose that
 * it does without, whose value may stay away too.
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @param lanes How many values are solved at once, at least one. The asked value
 * never waits for a lane, so there is one more at times.
 * @param found Receives each key once nothing can change it, in their order.
 * @param signals One list of numbers per pose, all of one length, that rise or dip
 * where the value may leave its line, and stay exactly equal where nothing happens.
 * @param bound The most that the value can miss the line between its own values at
 * two poses anywhere between them, Infinity where nothing useful is proved.
 */
export async function solveMotionKeys<T>(
  poses: readonly Float64Array[],
  solve: (pose: number, needed: Promise<void>) => Promise<T>,
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
  lanes: number,
  found: (key: IMotionKey<T>) => void,
  signals?: readonly Float64Array[],
  bound?: (from: number, to: number) => number,
): Promise<void> {
  const choice: ReturnType<typeof chooseMotionKeys<T>> = chooseMotionKeys(
    poses,
    miss,
    tolerance,
    (key: IMotionKey<T>): void => {
      // Nothing asks for a pose before a key any more.
      for (const pose of early.keys()) if (pose < key.pose) early.delete(pose);
      found(key);
    },
    signals,
    bound,
  );
  /** The values that are solved or being solved and not asked for yet. */
  const early: Map<number, readonly [value: Promise<T>, need: () => void]> = new Map();
  const taken: Set<number> = new Set();
  let busy: number = 0;
  let asked: IMotionKeyAsk | undefined;
  let candidates: Iterator<number> | undefined;
  let step: ReturnType<typeof choice.next> = choice.next();
  try {
    while (step.done !== true) {
      asked = step.value;
      candidates = undefined;
      const { pose }: IMotionKeyAsk = asked;
      const [value, need]: readonly [Promise<T>, () => void] = early.get(pose) ??
        start(pose);
      early.delete(pose);
      need();
      taken.add(pose);
      fill();
      step = choice.next(await value);
    }
  } finally {
    asked = undefined;
    candidates = undefined;
    early.clear();
    taken.clear();
  }

  function start(pose: number): readonly [Promise<T>, () => void] {
    ++busy;
    let need!: () => void;
    const value: Promise<T> = solve(
      pose,
      new Promise((resolve): void => {
        need = resolve;
      }),
    );
    // The asker meets a failure. The lane is free either way.
    value.catch((): void => undefined).finally(free);
    return [value, need];

    // The choice goes on with the asked value and fills the lanes itself.
    function free(): void {
      --busy;
      if (asked?.pose !== pose) fill();
    }
  }

  function fill(): void {
    // Completed guesses still retain their value. Bound both the active
    // work and this backlog, and resume the same candidate walk on release.
    if (asked === undefined || busy >= lanes || early.size >= lanes) return;
    candidates ??= asked.ahead()[Symbol.iterator]();
    for (;;) {
      const next = candidates.next();
      if (next.done) return;
      const pose = next.value;
      if (taken.has(pose) || early.has(pose)) continue;
      early.set(pose, start(pose));
      if (busy >= lanes || early.size >= lanes) return;
    }
  }
}
