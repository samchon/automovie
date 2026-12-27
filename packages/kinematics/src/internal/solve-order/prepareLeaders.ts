import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ILeadPart } from "./ILeadPart";
import type { IRelationLead } from "./IRelationLead";
import type { IRelationShareRow } from "./IRelationShareRow";
import { findRootWays } from "./findRootWays";
import { readLeads } from "./readLeads";
import { settleLeaders } from "./settleLeaders";
import { wholeLeaders } from "./wholeLeaders";

/** Read the same leaders for expanding a carrier chain and for ordering its solves. */
export function prepareLeaders(
  staging: IAutoMovieResolvedStaging,
  active: Int32Array,
): ILeaders {
  const statements: readonly number[] = Array.from(new Set(active)).sort(
    (a, b) => a - b,
  );
  const ways: ReadonlySet<number> = findRootWays(staging, statements);
  const leads: readonly IRelationLead[] = readLeads(
    staging,
    statements.filter(
      (one) => staging.statements[one]!.statement.type === "relation",
    ),
    ways,
  );
  const shares: readonly IRelationShareRow[] = settleLeaders(
    staging,
    leads,
    (groups) =>
      groups.map(
        (): ILeadPart => ({ part: 1 / groups.length, gains: null, yields: null }),
      ),
  );
  const leaders: Int32Array = wholeLeaders(staging, shares);
  const based: ReadonlySet<number> = findRootWays(
    staging,
    statements.filter(
      (one) => staging.statements[one]!.statement.type === "base",
    ),
  );
  return { statements, ways, leads, shares, leaders, based };
}

/** What the active declarations decide before any freedom or collision can join two parts. */
interface ILeaders {
  readonly statements: readonly number[];
  readonly ways: ReadonlySet<number>;
  readonly leads: readonly IRelationLead[];
  readonly shares: readonly IRelationShareRow[];
  readonly leaders: Int32Array;
  readonly based: ReadonlySet<number>;
}
