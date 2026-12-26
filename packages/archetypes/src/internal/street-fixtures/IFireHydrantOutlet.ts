import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { StreetFixtureDimension } from "./StreetFixtureDimension";

/** Where an outlet of a hydrant points and which sizes it reads. */
export interface IFireHydrantOutlet {
  /** Id of its part. */
  part: string;

  /** Id of its site. */
  site: AutoMovieArchetypeFireHydrant.Affordance;

  /** The level axis of the model along which it leaves the barrel. */
  axis: "x" | "z";

  /** Which way along that axis. */
  sign: 1 | -1;

  /** Its width inside. */
  bore: "pumperBore" | "hoseBore";

  /** Its face from the barrel's axis. */
  reach: Extract<StreetFixtureDimension, "pumperReach" | "hoseReach">;

  /** Why its face lies beyond the barrel. */
  reason: string;
}
