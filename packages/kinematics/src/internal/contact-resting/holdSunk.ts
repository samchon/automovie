import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import {
  relationAddressIndex,
  shareRelationAddressIndex,
} from "./relationAddressIndex";

/**
 * Hold contacts along their normal at the depth to which they go in. The second frame lies that far on
 * the inner side of the first one.
 *
 * @param sunk Metres for each contact, by `addressKey`.
 * @returns The same object where none goes in.
 */
export function holdSunk(
  timed: ITimed,
  sunk: ReadonlyMap<string, number>,
): ITimed {
  if (sunk.size === 0) return timed;
  const { staging } = timed;
  const index = relationAddressIndex(staging.statements);
  let next: IAutoMovieResolvedStatement[] | null = null;
  for (const [key, depth] of sunk) {
    const slots = index.get(key);
    if (slots === undefined) continue;
    for (let i = 0; i < slots.length; ++i) {
      const slot = slots[i]!;
      const one = (next ?? staging.statements)[slot]!;
      if (one.statement.type !== "relation") continue;
      if (next === null) next = staging.statements.slice();
      next[slot] = {
        ...one,
        statement: {
          ...one.statement,
          hold: {
            ...one.statement.hold,
            y: { type: "held", value: -depth },
          },
        },
      };
    }
  }
  if (next === null) return timed;
  shareRelationAddressIndex(next, index);
  return {
    ...timed,
    staging: {
      ...staging,
      statements: next,
    },
  };
}
