import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IPreparedModelArticulation } from "../articulated-placement/IPreparedModelArticulation";
import { preparePoseArchetype } from "../articulated-placement/preparePoseArchetype";
import type { ArchetypeShapesReader } from "../path-clearance/ArchetypeShapesReader";
import { checkArchetypeIds } from "./checkArchetypeIds";

/**
 * Build an archetype from the builder's own rest arrays: the builder's
 * constructor seam, kept in its own module so the builder imports the model
 * only as a type.
 *
 * @param props The rest geometry, contacts and properties the builder made.
 * @param readShapes A reader bound to the published geometry and cells.
 * @param articulation Private rest contact laws shared by equal declarations.
 * @returns The model over those arrays.
 */
export function buildNativeArchetype<Id extends string, D extends string>(
  props: AutoMovieArchetype.IProps<Id, D>,
  readShapes?: ArchetypeShapesReader,
  articulation?: IPreparedModelArticulation,
): AutoMovieArchetype<Id, D> {
  if (articulation === undefined)
    return new AutoMovieArchetype<Id, D>(props, undefined, readShapes);
  // Supplying a pose skips constructor admission. Check the fresh arrays
  // before binding the retained contact laws to this publication.
  checkArchetypeIds(props.archetype, props.parts, props.affordances);
  return new AutoMovieArchetype<Id, D>(
    props,
    undefined,
    readShapes,
    preparePoseArchetype(props, undefined, undefined, articulation),
  );
}
