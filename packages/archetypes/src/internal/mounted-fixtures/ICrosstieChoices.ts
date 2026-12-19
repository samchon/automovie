import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";

/** The discrete choices a crosstie is made by. */
export interface ICrosstieChoices {
  /** The sawn section, depth by face. */
  section: AutoMovieArchetypeObstacle.Section;

  /** The sawn length. */
  tieLength: AutoMovieArchetypeObstacle.TieLength;
}
