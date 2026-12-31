import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";
import type { IFrameScene } from "./IFrameScene";

/** Follow each direction once, in the order of successive scans of the relations. */
export function carriedThrough(
  relations: IFrameScene["relations"],
  bodies: Iterable<number>,
  isFixed?: (body: number) => boolean,
): ReadonlySet<number> {
  const group: Set<number> = new Set(bodies);
  if (!relations.length || !group.size) return group;
  const waiting: Map<number, ITransfer[]> = new Map<number, ITransfer[]>();
  const ready: AutoMovieGeometryPriorityQueueOperations.IBinaryMinHeap<ITransfer> = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<ITransfer>((
    a: ITransfer,
    b: ITransfer,
  ): boolean =>
    a.pass < b.pass || (a.pass === b.pass && a.order < b.order),
  );
  // A destination can unlock an earlier statement only on the next pass.
  // Preserve that order for callers that report the first body they encounter.
  function carry(
    targets: readonly number[],
    pass: number,
    order: number,
  ): void {
    for (const body of targets) {
      if (group.has(body) || isFixed?.(body)) continue;
      group.add(body);
      const pending: ITransfer[] | undefined = waiting.get(body);
      if (!pending) continue;
      for (const next of pending) {
        if (next.pass !== 0) continue;
        next.pass = next.order > order ? pass : pass + 1;
        ready.push(next);
      }
      waiting.delete(body);
    }
  }
  function visit(
    from: readonly number[],
    to: readonly number[],
    order: number,
  ): void {
    if (!to.length) return;
    if (from.some((body: number): boolean => group.has(body)))
      return carry(to, 1, order);
    const edge: ITransfer = { order, targets: to, pass: 0 };
    for (const body of from) {
      const pending: ITransfer[] | undefined = waiting.get(body);
      if (pending) pending.push(edge);
      else waiting.set(body, [edge]);
    }
  }
  for (const [index, { a, b, lead }] of relations.entries()) {
    const first: readonly number[] = owners(a);
    const second: readonly number[] = owners(b);
    if (lead > 0) visit(first, second, 2 * index);
    if (lead < 1) visit(second, first, 2 * index + 1);
  }
  while (ready.size()) {
    const { targets, pass, order }: ITransfer = ready.pop();
    carry(targets, pass, order);
  }
  return group;
}

interface ITransfer {
  readonly order: number;
  readonly targets: readonly number[];
  pass: number;
}

function owners(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body < 0 ? [] : [frame.body];
  const bodies: number[] = [];
  for (const part of frameParts(frame))
    if (part.type !== "derived" && part.body >= 0) bodies.push(part.body);
  return bodies;
}
