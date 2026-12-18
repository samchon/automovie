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
  const specimenDigest: string = spec.specimenDigest;
  if (
    typeof specimenDigest !== "string" ||
    !/^sha256:[0-9a-f]{64}$/u.test(specimenDigest)
  )
    throw new Error("A skin spec requires the assembly source digest");
  return digestSkinArgument({
    builder: "AutoMovieHumanPreparedSkin.prepareSpec",
    version: PREPARED_SKIN_VERSION,
    revision: spec.revision,
    skeletonId: spec.skeletonId,
    chord: spec.chord,
    chords: spec.chords,
    grid: spec.grid,
    piecesChord: spec.piecesChord,
    eyeGrid: spec.eyeGrid,
    mouthLod: spec.mouthLod,
    jaw: spec.jaw,
    specimenDigest,
    options: {
      contact: spec.contact,
      includeCoordinates: spec.includeCoordinates === false ? false : undefined,
    },
    construction: spec.construction,
    data: digestHumanSkinTables("construction"),
  });
}
