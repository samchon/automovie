import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import type { IContactGap } from "./IContactGap";
import { resolveContactMaterial } from "./resolveContactMaterial";

/**
 * What the sound of a participant lacks, or null when it is complete. The size
 * counts only for a substance that rings as a bar: a soft body, and one that
 * declares its own modes, sound alike at every size.
 */
export function bodyGap(
  subject: string,
  known: boolean,
  measured: boolean,
  material: AutoMovieAcousticMaterial,
): IContactGap | null {
  if (!known) return { missing: "model", subject };
  return !measured && resolveContactMaterial(material).kind === "beam"
    ? { missing: "size", subject }
    : null;
}
