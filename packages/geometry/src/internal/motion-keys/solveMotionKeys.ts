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
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @param lanes How many values are solved at once, at least one. The asked value
 * never waits for a lane, so there is one more at times.
 * @param found Receives each key once nothing can change it, in their order.
 */
export async function solveMotionKeys<T>(
  poses: readonly Float64Array[],
  solve: (pose: number) => Promise<T>,
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
  lanes: number,
  found: (key: IMotionKey<T>) => void,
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
  );
  /** The values that are solved or being solved and not asked for yet. */
  const early: Map<number, Promise<T>> = new Map();
  const taken: Set<number> = new Set();
  let busy: number = 0;
  let asked: IMotionKeyAsk | undefined;
  let step: ReturnType<typeof choice.next> = choice.next();
  try {
    while (step.done !== true) {
      asked = step.value;
      const { pose }: IMotionKeyAsk = asked;
      const value: Promise<T> = early.get(pose) ?? start(pose);
      early.delete(pose);
      taken.add(pose);
      fill();
      step = choice.next(await value);
    }
  } finally {
    asked = undefined;
  }

  function start(pose: number): Promise<T> {
    ++busy;
    const value: Promise<T> = solve(pose);
    value.then(free, free);
    return value;

    // The choice goes on with the asked value and fills the lanes itself.
    function free(): void {
      --busy;
      if (asked?.pose !== pose) fill();
    }
  }

  function fill(): void {
    if (asked === undefined || busy >= lanes) return;
    for (const pose of asked.ahead()) {
      if (taken.has(pose) || early.has(pose)) continue;
      early.set(pose, start(pose));
      if (busy >= lanes) return;
    }
  }
}
