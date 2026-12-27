import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { groupPieces } from "../piece-joining/groupPieces";
import { isSameList } from "../piece-joining/isSameList";
import type { IMadeMovement } from "./IMadeMovement";

/**
 * Lay the bodies again from which something else is made than before, and keep
 * the curves of every other one.
 *
 * It serves a part of the work in which no body reads another one.
 *
 * @param from What the curves of each body are made from, by its number.
 * @param before What was made last, or `undefined`.
 * @param lay Makes the curves of these bodies.
 */
export function layByBody(
  from: ReadonlyMap<number, readonly unknown[]>,
  before: IMadeMovement.IParts | undefined,
  lay: (
    bodies: ReadonlySet<number>,
  ) => IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]>,
): IAutoMovieStagingResult<IMadeMovement.IParts> {
  const isKept = (body: number, own: readonly unknown[]): boolean => {
    const old: IMadeMovement.IPart | undefined = before?.get(body);
    return old !== undefined && isSameList(old.from, own);
  };
  const open: ReadonlySet<number> = new Set(
    [...from].flatMap(([body, own]) => (isKept(body, own) ? [] : [body])),
  );
  if (open.size === 0 && before !== undefined && before.size === from.size)
    return { success: true, value: before };
  const laid: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =
    lay(open);
  if (!laid.success) return laid;
  const groups = groupPieces(laid.value);
  return {
    success: true,
    value: new Map(
      [...from].map(([body, own]): [number, IMadeMovement.IPart] => [
        body,
        open.has(body)
          ? { from: own, pieces: groups.get(body) ?? [] }
          : before!.get(body)!,
      ]),
    ),
  };
}
