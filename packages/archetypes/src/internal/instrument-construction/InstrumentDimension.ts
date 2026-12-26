import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import type { AutoMovieArchetypeSideDrum } from "../../models/music/AutoMovieArchetypeSideDrum";
import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";

/** The dimensions across the five instrument families. */
export type InstrumentDimension =
  | AutoMovieArchetypeUprightPiano.Dimension
  | AutoMovieArchetypeGuitar.Dimension
  | AutoMovieArchetypeViolin.Dimension
  | AutoMovieArchetypeSideDrum.Dimension
  | AutoMovieArchetypeBugle.Dimension;
