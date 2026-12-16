import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";

/** Builder-owned declarations before physical reduction and public ownership. */
export interface IArchetypeInventory<Id extends string> {
  readonly inventory: IArchetypeBuilderParts;
  readonly affordances: (IAutoMovieAffordance & { id: Id })[];
  readonly spans: AutoMovieArchetypeSpan.ISpan[];
  readonly fractures: AutoMovieArchetypeFracture.ISet[];
  readonly record: IAutoMovieArchetypeRecord | undefined;
}
