import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IFrameScene } from "./IFrameScene";

/**
 * Numbers of the bodies whose common mass is asked, with all that they carry, ascending.
 *
 * A relation gives one side its place by the share of its `lead` and the other side by the
 * rest. Whatever has a part of its place from a body of the group belongs to the group.
 */
export function massGroup(
  relations: IFrameScene["relations"],
  bodies: Int32Array,
): readonly number[] {
  const owners = (frame: IAutoMovieResolvedFrame): readonly number[] =>
    frame.type === "derived"
      ? frame.of.flatMap(owners)
      : frame.body < 0
        ? []
        : [frame.body];
  const group: Set<number> = new Set(bodies);
  const sides = relations.map(({ a, b, lead }) => ({
    a: owners(a),
    b: owners(b),
    lead,
  }));
  for (let size: number = -1; size !== group.size; ) {
    size = group.size;
    for (const { a, b, lead } of sides) {
      if (lead > 0 && a.some((body: number): boolean => group.has(body)))
        for (
        const body of
        b
      )
        group.add(body);
      if (lead < 1 && b.some((body: number): boolean => group.has(body)))
        for (
        const body of
        a
      )
        group.add(body);
    }
  }
  return [...group].sort((left: number, right: number): number => left - right);
}
