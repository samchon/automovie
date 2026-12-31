import type { IAutoMovieCountedGroup, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";

/** Button centres on the remote's face, numbered across each row from the upper left. */
export function remoteKeyField<D extends string>(
  keys: AutoMovieArchetypeRemote.IBuild["keys"],
  width: IAutoMovieModelDeclaration.IBind<number, D>,
  height: IAutoMovieModelDeclaration.IBind<number, D>,
) {
  type Scope = D | IAutoMovieCountedGroup.Index;
  const centre = scaled<never>(0.5, difference<never>(keys.columns, 1));
  const column = difference<Scope>({ dimension: "{column}" }, centre);
  const drop = scaled<Scope>({ dimension: "{row}" }, keys.down);
  return {
    rows: {
      name: "rows", value: keys.rows, least: 0, most: MOST_COPIES,
      reason: "Keys stand in whole rows.",
    },
    columns: {
      name: "columns", value: keys.columns, least: 0, most: MOST_COPIES,
      reason: "Keys stand in whole columns.",
    },
    id: "key{column.flat}",
    site: "keyPush{column.flat}",
    x: scaled<Scope>(scaled<Scope>(column, keys.across), width),
    y: difference<Scope>(scaled<D>(keys.y, height), scaled<Scope>(drop, width)),
  } as const;
}
