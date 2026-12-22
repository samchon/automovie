import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinTables } from "./digestHumanSkinTables";
import { digestSkinArgument } from "./digestSkinArgument";

/**
 * Identify a prepared skin before constructing the figure.
 *
 * The spec cannot predict which features the mesh will activate. Include
 * all rig tables and the oral anatomy and sampling data that determine
 * the lining, crowns and other detached pieces.
 */
export function digestHumanSkinSpec(spec: IHumanSkinPreparationSpec): string {
  return digestSkinArgument({
    builder: "AutoMovieHumanPreparedSkin.prepareSpec",
    version: PREPARED_SKIN_VERSION,
    revision: spec.revision,
    skeletonId: spec.skeletonId,
    parameters: spec.parameters,
    drawn: spec.drawn === true,
    piecesChord: spec.piecesChord,
    jaw: spec.jaw,
    options: {
      contact: spec.contact,
      includeCoordinates: spec.includeCoordinates === false ? false : undefined,
    },
    data: digestHumanSkinTables("construction"),
  });
}
