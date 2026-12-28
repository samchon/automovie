import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring paired swinging saloon doors as a reusable part. */
export interface IDeclareSaloonDoorPartParams
  extends Partial<Record<AutoMovieArchetypeSaloonDoor.Dimension, PartMeasure>> {
  /** Catalogue clear-width label (`"30in"`, `"32in"`, `"36in"`). Default `"32in"`. */
  readonly size?: AutoMovieArchetypeSaloonDoor.Opening;

  /** Build clearances, swing stop and spring hinge over `SALOON_DOOR_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeSaloonDoor.IBuild>;

  /** Color of the leaves as `#rrggbb`. */
  readonly color?: string;
}
