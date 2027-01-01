import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";
import { holdsAt } from "./holdsAt";
import { isStill } from "./isStill";

/**
 * Numbers of the bodies whose masses count at some second of a motion when the common mass of
 * some of them is asked: these and all that they carry then.
 *
 * What a body carries grows only where a relation begins. A share that changes is taken as
 * one between 0 and 1, so both sides count as carriers.
 *
 * @param selections Prepared queries of the played and laid motions within one report.
 */
export function massBodies(
  motion: IAutoMovieStagedMotion,
  bodies: Int32Array,
  selections?: Map<IAutoMovieStagedMotion, (roots: Int32Array) => ReadonlySet<number>>,
): ReadonlySet<number> {
  let select = selections?.get(motion);
  if (!select) {
    select = prepareMassBodies(motion);
    selections?.set(motion, select);
  }
  return select(bodies);
}

interface ICarry {
  readonly interval: IAutoMovieMotionInterval;
  readonly targets: readonly number[];
}

/** Index possible transfers once for all mass selections of this motion. */
function prepareMassBodies(
  motion: IAutoMovieStagedMotion,
): (bodies: Int32Array) => ReadonlySet<number> {
  const seconds = new Set([motion.interval.start]);
  const outgoing = new Map<number, ICarry[]>();
  for (const { interval, a, b, lead } of motion.relations) {
    seconds.add(interval.start);
    const share: number = lead < 0 ? 1 : shareOf(motion.curves[lead]!);
    const first: readonly number[] = owners(a);
    const second: readonly number[] = owners(b);
    if (share > 0) add(first, { interval, targets: second });
    if (share < 1) add(second, { interval, targets: first });
  }
  return (bodies: Int32Array): ReadonlySet<number> => {
    if (!bodies.some((body) => outgoing.has(body))) return new Set(bodies.slice().sort());
    const found = new Set<number>();
    for (const second of seconds) {
      // Start afresh. A body carried earlier cannot pass on that load after release.
      const active = new Set(bodies);
      for (const body of active) {
        const edges: readonly ICarry[] | undefined = outgoing.get(body);
        if (!edges) continue;
        for (const { interval, targets } of edges)
          if (holdsAt(interval, second, "right"))
            for (const target of targets) active.add(target);
      }
      // Starts follow declaration order. Each contributes its new members in number order.
      const added: number[] = [];
      for (const body of active) if (!found.has(body)) added.push(body);
      for (const body of added.sort((a, b) => a - b)) found.add(body);
    }
    return found;
  };

  function add(sources: readonly number[], edge: ICarry): void {
    if (!edge.targets.length) return;
    for (const body of sources) {
      const list: ICarry[] | undefined = outgoing.get(body);
      if (list) list.push(edge);
      else outgoing.set(body, [edge]);
    }
  }
}

/** As in carriedThrough, only the concrete frames inside a derived frame transfer mass. */
function owners(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body < 0 ? [] : [frame.body];
  const bodies = new Set<number>();
  for (const part of frameParts(frame))
    if (part.type !== "derived" && part.body >= 0) bodies.add(part.body);
  return [...bodies];
}

function shareOf(
  { coefficients, width, repeats }: IAutoMovieStagedCurve,
): number {
  return !repeats && isStill(coefficients, width) ? coefficients[0]! : 0.5;
}
