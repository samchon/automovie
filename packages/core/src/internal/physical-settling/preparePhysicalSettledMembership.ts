import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { IPhysicalSettledMembership } from "./IPhysicalSettledMembership";

/**
 * Keep membership current at the held-pose writes of a freshly bound run.
 * Box2D moves solver-set membership on wake in b2WakeSolverSet, commit
 * 8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3 (MIT). These owners are read in
 * input order because sampling passivity can latch a release on that tick.
 */
export function preparePhysicalSettledMembership(
  bound: Pick<IAutoMovieCorePhysicalBinding, "settled">,
): IPhysicalSettledMembership {
  const settled: Set<number> = new Set();
  let ordered: readonly number[] | undefined = [];
  return {
    get size(): number {
      return settled.size;
    },
    owners(): readonly number[] {
      // A wake may remove members while traversing this snapshot.
      return (ordered ??= [...settled].sort(
        (a: number, b: number): number => a - b,
      ));
    },
    write(
      at: number,
      held: IAutoMovieCorePhysicalBinding["settled"][number],
    ): void {
      bound.settled[at] = held;
      if (held === undefined) {
        if (settled.delete(at)) ordered = undefined;
      } else if (!settled.has(at)) {
        settled.add(at);
        ordered = undefined;
      }
    },
  };
}
