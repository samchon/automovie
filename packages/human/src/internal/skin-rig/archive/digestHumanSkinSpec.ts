import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinTables } from "./digestHumanSkinTables";
import { digestSkinArgument } from "./digestSkinArgument";

/**
 * Identify a preparation by the content of its pre-realization spec, before
 * construction runs. The realized mesh, frames, mouth anatomy, landmarks and
 * pieces all derive deterministically from the spec, so hashing the spec —
 * its parameter preset content, chords and static flags, the preparation
 * version, and every source data table preparation may read — invalidates
 * the published archive on any parameter, level-of-detail, chord, body-rig,
 * version or data-table change.
 *
 * Unlike the realized-input digest, the spec digest cannot know which tables
 * a derived mesh will make preparation read, so it covers every table
 * unconditionally: a table edit always invalidates, and no edit can ever
 * leave a stale archive validating.
 */
export function digestHumanSkinSpec(spec: IHumanSkinPreparationSpec): string {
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
    specimenDigest: spec.specimenDigest,
    // prepareHumanSkin reads bodyRig truthily, so every truthy value prepares
    // the same skin. Hash the normalized flag so equivalent inputs share one
    // identity and a false flag stops invalidating the cache.
    options: {
      method: spec.method,
      correctives: spec.correctives,
      contact: spec.contact,
      bodyRig: spec.bodyRig ? true : undefined,
      includeCoordinates: spec.includeCoordinates === false ? false : undefined,
    },
    construction: spec.construction,
    data: digestHumanSkinTables({
      tongueContact: true,
      contact: true,
      eyes: true,
      bodyRig: true,
    }),
  });
}
