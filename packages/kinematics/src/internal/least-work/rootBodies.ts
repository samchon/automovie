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
 *
 * @param stated Numbers of the statements that give the body a base.
 * @param ways What carries each body on a way, by its number.
 */
export function rootBodies(
  staging: IAutoMovieResolvedStaging,
  stated: readonly number[],
  ways: readonly (readonly IAutoMovieResolvedPieces[])[],
  body: number,
): ReadonlySet<number> {
  const holderOf = (number: number): readonly number[] =>
    ways[number]!.flatMap(
      ({ holder }: IAutoMovieResolvedPieces): readonly number[] => {
        const frame = holder < 0 ? null : carryingFrame(staging, holder, number);
        return frame === null ? [] : [frame.body];
      },
    );
  const waits: number[] = [];
  for (const number of stated) {
    const { statement, frames } = staging.statements[number]!;
    if (statement.type !== "base") continue;
    const hasRoot: boolean = statement.root !== undefined || statement.phasePose?.writesRoot === true;
    const hasSupport: boolean = statement.phasePose?.support !== undefined;
    if (!hasRoot && !hasSupport) continue;
    // Where the body begins and what carries it is the same for each of its bases.
    if (waits.length === 0)
      waits.push(...frameBodies(staging, staging.bodies[body]!.start?.in ?? null), ...holderOf(body));
    if (statement.root?.in !== undefined)
      waits.push(...frameBodies(staging, frames[0]!));
    if (hasSupport) {
      const supportIdx: number = statement.root?.in !== undefined ? 1 : 0;
      waits.push(...frameBodies(staging, frames[supportIdx]!));
    }
  }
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
  const inner = frame.of.flatMap((one: IAutoMovieResolvedFrame): readonly number[] =>
    frameBodies(staging, one),
  );
  // A projection follows the surface as well as the source of the ray.
  return frame.rule.type === "projected" ? [...inner, ...frame.bodies] : inner;
}
