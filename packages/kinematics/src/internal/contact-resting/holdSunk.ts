import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";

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
  let next: IAutoMovieResolvedStatement[] | null = null;
  for (let i = 0; i < staging.statements.length; ++i) {
    const one = staging.statements[i]!;
    if (one.statement.type !== "relation") continue;
    const depth: number | undefined = sunk.get(addressKey(one.address));
    if (depth === undefined) continue;
    if (next === null) next = staging.statements.slice();
    next[i] = {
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
  if (next === null) return timed;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: next,
    },
  };
}
