import type { IAutoMovieModelProducts } from "@automovie/interface";

import { readSkinEnvelope } from "../skin-rig/archive/readSkinEnvelope";

/** Validate the envelope of a budget-admitted local archive without restoring the mesh. */
export function verifyHumanArchive(
  preparation: Pick<IAutoMovieModelProducts.ISkinPreparation, "identity">,
  archive: Uint8Array,
): boolean {
  try {
    readSkinEnvelope(archive, preparation.identity, archive.byteLength);
    return true;
  } catch {
    return false;
  }
}
