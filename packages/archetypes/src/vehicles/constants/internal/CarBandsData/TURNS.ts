import { AutoMovieArchetypeBand } from "../../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../../core/IAutoMovieArchetypeBand";

import { hatchbacks } from "./hatchbacks";
import { HATCH } from "./HATCH";

/*
 * The turns lock to lock of a class whose models state none: the span of the
 * hatchbacks' read grades, borrowed for want of the class's own.
 */
export const TURNS: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "",
  ...hatchbacks("lockTurns"),
  `${HATCH}: the grades' turns lock to lock, borrowed by a class whose models state none`,
  true,
);
