import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IReadingNumbers } from "./IReadingNumbers";
import { addressKey } from "./addressKey";

/** Find the bodies of one reading in another one by their ids, and its statements by their addresses. */
export function numbersBetween(from: Reading, to: Reading): IReadingNumbers {
  const bodies: ReadonlyMap<string, number> = new Map(
    to.bodies.map(({ id }, body) => [id, body]),
  );
  const statements: ReadonlyMap<string, number> = new Map(
    to.statements.map(({ address }, statement) => [
      addressKey(address),
      statement,
    ]),
  );
  return {
    bodies: Int32Array.from(from.bodies, ({ id }) => bodies.get(id) ?? -1),
    statements: Int32Array.from(
      from.statements,
      ({ address }) => statements.get(addressKey(address)) ?? -1,
    ),
  };
}

type Reading = Pick<IAutoMovieResolvedStaging, "bodies" | "statements">;
