import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";

import type { Contact } from "./Contact";
import type { Dimension } from "./Dimension";
import type { IProfile } from "./IProfile";

/**
 * Finish a silhouette at its profile's mass.
 * Parameter builder: The silhouette with its lock laid.
 * Parameter profile: The silhouette's record and proportions.
 * Returns: The inert model.
 */
export function build<Id extends string>(
  builder: AutoMovieArchetypeBuilder<Contact | Id, Dimension>,
  profile: IProfile,
): AutoMovieArchetype<Contact | Id, Dimension> {
  return builder.build(profile.mass);
}
