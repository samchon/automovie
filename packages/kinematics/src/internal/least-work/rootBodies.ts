import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { massGroup } from "../frame-reading/massGroup";
import { carryingFrame } from "./carryingFrame";
import { joinedRelations } from "./joinedRelations";

/**
 * List the bodies whose movement has to be laid before the root of a body.
 *
 * They are those of the frames in which its bases state the root and in which it begins, and
 * of whatever carries one of them on a way. A body whose bases state no root waits for none.
 */
export function rootBodies(
  staging: IAutoMovieResolvedStaging,
  carried: readonly IAutoMovieResolvedPieces[],
  body: number,
): ReadonlySet<number> {
  const holderOf = (number: number): readonly number[] =>
    carried.filter((one: IAutoMovieResolvedPieces): boolean => one.body === number && one.holder >= 0)
      .flatMap(({ holder }: IAutoMovieResolvedPieces): readonly number[] => {
        const frame = carryingFrame(staging, holder, number);
        return frame === null ? [] : [frame.body];
      });
  const waits: number[] = staging.statements.flatMap(
    ({ statement, bodies, frames }): readonly number[] =>
      statement.type === "base" && bodies[0] === body && statement.root !== undefined
        ? [
            ...(statement.root.in === undefined ? [] : frameBodies(staging, frames[0]!)),
            ...frameBodies(staging, staging.bodies[body]!.start?.in ?? null),
            ...holderOf(body),
          ]
        : [],
  );
  const found: Set<number> = new Set();
  for (
    let next: number | undefined = waits.pop();
    next !== undefined;
    next = waits.pop()
  ) {
    if (next < 0 || found.has(next)) continue;
    found.add(next);
    waits.push(...holderOf(next));
  }
  return found;
}

/**
 * Numbers of the bodies that a frame reads. A common mass counts all that a relation ever joins to it.
 * A frame of the movement without some statements is known before, so nothing has to be laid for it.
 */
function frameBodies(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame | null,
): readonly number[] {
  if (frame === null) return [];
  if (frame.type !== "derived") return [frame.body];
  if (frame.rule.type === "mass")
    return massGroup(joinedRelations(staging), frame.bodies);
  if (frame.rule.type === "base" && frame.rule.without !== undefined) return [];
  return frame.of.flatMap((one: IAutoMovieResolvedFrame): readonly number[] =>
    frameBodies(staging, one),
  );
}
