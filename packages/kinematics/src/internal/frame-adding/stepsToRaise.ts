import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import { comparedFrames } from "../least-work/comparedFrames";
import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { joinedLinks } from "./joinedLinks";

/**
 * Tell which steps have to be done before a frame is led to where an addition wants it.
 *
 * A step leads the frames of its own bodies. What a relation holds to such a frame all along has to go with it.
 * Until the step of that other body is done, the body stands somewhere else, and afterwards it must not be
 * left behind. So the frame is led once, after the last of these steps, together with the bodies of them all.
 * Frames that move one body in one step are led at one time, since they need one pose.
 *
 * @param pieces The movement. What a relation carries hangs on the link anyway, so nothing waits for it.
 * @returns Each frame with its steps in rising order, once for each step that works on its bodies.
 */
export function stepsToRaise(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly AutoMovieKinematicsMotionAddition.IFrame[],
): readonly IRaise[] {
  const { staging, reads, steps, schedule: { seconds } } = timed;
  const found: IFound[] = frames.flatMap((frame): readonly IFound[] => {
    const { addition, target } = frame;
    const [, moved]: ReturnType<typeof comparedFrames> = comparedFrames(staging.statements[addition]!, { target });
    const owners: readonly number[] = ownersOfFrame(moved);
    const movers: ReadonlySet<number> = new Set(reads.statements[addition]!.may.map((
      { body },
    ) => body));
    const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(moved);
    const { start, end } = statementInterval(staging, seconds, addition);
    return steps.flatMap(({ stretches }, own): readonly IFound[] => {
      const lives = stretches.filter(({ body }) => movers.has(body));
      if (
        lives.length === 0 || !stretches.some(({ body }) => owners.includes(body))
      )
        return [];
      const time: IAutoMovieMotionInterval = {
        start: Math.max(start, Math.min(...lives.map(({ from }) => seconds[from]!))),
        end: Math.min(end, Math.max(...lives.map(({ to }) => seconds[to]!))),
      };
      const joined: ReadonlySet<number> = rigid === null || rigid.body < 0 || time.end < time.start
        ? new Set()
        : joinedLinks(timed, pieces, [rigid], time).bodies;
      return [{
        frame,
        bodies: new Set([...lives.map(({ body }) => body), ...joined]),
        steps: steps.flatMap((other, index) =>
          (index === own || other.stretches.some(({ body, from, to }) =>
            joined.has(body) && overlapInTime({ start: seconds[from]!, end: seconds[to]! }, time))
            ? [index]
            : [])),
      }];
    });
  });

  // What one takes on can join it to another, so propagate along entries sharing a body via a worklist.
  const n: number = found.length;
  if (n > 1) {
    const stepSets: Set<number>[] = found.map(({ steps: s }) => new Set(s));
    const byBody: Map<number, number[]> = new Map();
    for (let i: number = 0; i < n; ++i) {
      for (const body of found[i]!.bodies) {
        let list: number[] | undefined = byBody.get(body);
        if (list === undefined) {
          list = [];
          byBody.set(body, list);
        }
        list.push(i);
      }
    }
    const neighbors: number[][] = Array.from({ length: n }, () => []);
    for (const list of byBody.values()) {
      if (list.length < 2) continue;
      for (let a: number = 0; a < list.length; ++a) {
        const u: number = list[a]!;
        for (let b: number = a + 1; b < list.length; ++b) {
          const v: number = list[b]!;
          neighbors[u]!.push(v);
          neighbors[v]!.push(u);
        }
      }
    }
    const inQueue: Uint8Array = new Uint8Array(n).fill(1);
    const queue: number[] = Array.from({ length: n }, (_, i) => i);
    for (let head: number = 0; head < queue.length; ++head) {
      const i: number = queue[head]!;
      inQueue[i] = 0;
      const setA: Set<number> = stepSets[i]!;
      for (const j of neighbors[i]!) {
        const setB: Set<number> = stepSets[j]!;
        let shared: boolean = false;
        const [smaller, larger]: readonly [Set<number>, Set<number>] =
          setA.size <= setB.size ? [setA, setB] : [setB, setA];
        for (const s of smaller) {
          if (larger.has(s)) {
            shared = true;
            break;
          }
        }
        if (!shared) continue;
        const beforeA: number = setA.size;
        const beforeB: number = setB.size;
        if (beforeA === beforeB) {
          let allSame: boolean = true;
          for (const s of setA) {
            if (!setB.has(s)) {
              allSame = false;
              break;
            }
          }
          if (allSame) continue;
        }
        for (const s of setB) setA.add(s);
        for (const s of setA) setB.add(s);
        if (setA.size > beforeA && inQueue[i] === 0) {
          inQueue[i] = 1;
          queue.push(i);
        }
        if (setB.size > beforeB && inQueue[j] === 0) {
          inQueue[j] = 1;
          queue.push(j);
        }
      }
    }
    for (let i: number = 0; i < n; ++i) {
      const own: IFound = found[i]!;
      const merged: Set<number> = stepSets[i]!;
      if (merged.size > own.steps.length)
        found[i] = { ...own, steps: [...merged].sort((one, other) => one - other) };
    }
  }
  return found;
}

/** One frame with the steps after which it is led. */
interface IRaise {
  readonly frame: AutoMovieKinematicsMotionAddition.IFrame;
  readonly steps: readonly number[];
}

/** The same with the bodies that are led for it. */
interface IFound extends IRaise {
  readonly bodies: ReadonlySet<number>;
}
