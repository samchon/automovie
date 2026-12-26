import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { carryingFrame } from "./carryingFrame";
import { wholeBody } from "./wholeBody";

/**
 * Prepare to add to what a statement reads the bodies that hold those in it, since a held root moves
 * with every joint of its holder.
 *
 * Who holds whom hangs on the movement alone, so it is found once for everything that reads it.
 */
export function prepareHeldReads(
  { staging, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "pieces">,
): (unknowns: readonly IUnknown[]) => readonly IUnknown[] {
  let carriers: ReadonlyMap<number, ReadonlySet<number>> | undefined;
  return (unknowns) => {
    const reads: IUnknown[] = [...unknowns];
    const seen: Set<number> = new Set();
    const open: number[] = unknowns.filter(({ root }): boolean => root).map(
      ({ body }): number => body,
    );
    for (
      let body: number | undefined = open.pop();
      body !== undefined;
      body = open.pop()
    ) {
      if (seen.has(body)) continue;
      seen.add(body);
      for (const carrier of (carriers ??= listCarriers()).get(body) ?? []) {
        if (seen.has(carrier)) continue;
        reads.push(wholeBody(staging, carrier));
        open.push(carrier);
      }
    }
    return reads;
  };

  /** The bodies that carry each body that is held, in order of time. */
  function listCarriers(): ReadonlyMap<number, ReadonlySet<number>> {
    const found: Map<number, Set<number>> = new Map();
    for (const { body, holder } of pieces) {
      if (holder < 0) continue;
      const carrier: number = carryingFrame(staging, holder, body)?.body ?? -1;
      if (carrier < 0) continue;
      const own: Set<number> | undefined = found.get(body);
      if (own === undefined) found.set(body, new Set([carrier]));
      else own.add(carrier);
    }
    return found;
  }
}

type IUnknown = IAutoMovieResolvedPart.IUnknown;
