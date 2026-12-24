import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import type { ContactEdges } from "./ContactEdges";
import type { ContactModeMaterial } from "./ContactModeMaterial";
import type { IContactGap } from "./IContactGap";
import { beamThickness } from "./beamThickness";
import { resolveContactMaterial } from "./resolveContactMaterial";

/**
 * What the sound of a participant lacks, or null when it is complete. The size
 * counts only for a substance that rings by bending: a soft body, and one that
 * declares its own modes, sound alike at every size.
 *
 * @param material Undefined where nothing states how the body sounds.
 * @param edges Null for ground, which does not ring, and undefined where no shape
 *   tells the size.
 */
export function bodyGap(
  subject: string,
  material: AutoMovieAcousticMaterial | undefined,
  edges: ContactEdges | null | undefined,
): IContactGap | null {
  if (material === undefined) return { missing: "material", subject };
  const row: ContactModeMaterial = resolveContactMaterial(material);
  return row.kind === "modes" || edges === null || (edges && beamThickness(row, edges) > 0)
    ? null
    : { missing: "size", subject };
}
