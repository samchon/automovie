import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";

/** Where an outlet of a hydrant points and which sizes it reads. */
export interface IFireHydrantOutlet {
  /** Id of its part. */
  part: string;

  /** The level axis of the model along which it leaves the barrel. */
  axis: "x" | "z";

  /** Which way along that axis. */
  sign: 1 | -1;

  /** Its width inside. */
  bore: "pumperBore" | "hoseBore";

  /** Its face from the barrel's axis. */
  reach: Extract<AutoMovieArchetypeStreetFixture.Dimension, "pumperReach" | "hoseReach">;

  /** Why its face lies beyond the barrel. */
  reason: string;
}
