import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { walkBounds } from "../motion-measuring/walkBounds";
import type { IContactSpan } from "./IContactSpan";
import type { IStatedDirection } from "./IStatedDirection";
import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";
import { listDirections } from "./listDirections";

/**
 * Read what a relation states for its six directions, as one value for its whole time.
 *
 * A limit that changes is read at its keys and at both ends of the time, and the narrowest value
 * counts, because one place serves all of it. Limits that leave no value between them then give
 * their middle. A held value that changes counts as in the middle of the time.
 */
export function readDirections(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  { from, to }: IContactSpan,
): readonly IStatedDirection[] {
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  const valueAt = (bound: IMeasureBound, second: number): number => {
    const begin: number | undefined = bound.cuts.filter((cut) => cut < second).at(
      -1,
    );
    const [a, b, c, d] = bound.from(begin ?? second);
    const over: number = second - (begin ?? second);
    return a! + over * (b! + over * (c! + over * d!));
  };
  const span = (bound: IMeasureBound | null): readonly number[] =>
    (bound
      ? [from, ...bound.cuts.filter((cut) => cut > from && cut < to), to].map(
          (second) => valueAt(bound, second),
        )
      : []);
  return listDirections(resolved.statement as RelationStatement).map((
    direction: RelationDirection,
  ): IStatedDirection => {
    if (direction.type === "open")
      return { type: direction.type, moment: -1, least: null, most: null };
    if (direction.type === "kept")
      return { type: direction.type, moment: walk.moment(), least: null, most: null };
    if (direction.type === "rested")
      return { type: direction.type, moment: direction.at === undefined ? -1 : walk.moment(), least: null, most: null };
    if (direction.type === "held") {
      const held: number = valueAt(walkBounds(walk, seconds, { least: direction.value }).least!, (from + to) / 2);
      return { type: direction.type, moment: -1, least: held, most: held };
    }
    const bounds = walkBounds(walk, seconds, direction);
    const [lower, upper] = [span(bounds.least), span(bounds.most)];
    const least: number | null = lower.length ? Math.max(...lower) : null;
    const most: number | null = upper.length ? Math.min(...upper) : null;
    if (least === null || most === null || least <= most)
      return { type: direction.type, moment: -1, least, most };
    return { type: direction.type, moment: -1, least: (least + most) / 2, most: (least + most) / 2 };
  });
}
