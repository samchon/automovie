import type { IHumanMasterLodProfile } from "../internal/native-body/master-lod/IHumanMasterLodProfile";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";

/**
 * Serialize a `Map`-backed `IHumanMasterLodProfile` into the JSON fields of
 * {@link IHumanSkinPreparationSpec} so capture subjects and the Node-side
 * preparation child hash and execute identical LOD parameters.
 */
export function serializeHumanMasterLodProfile(
  profile: IHumanMasterLodProfile,
): Pick<
  IHumanSkinPreparationSpec,
  "chord" | "chords" | "grid" | "piecesChord" | "eyeGrid" | "mouthLod" | "construction"
> {
  return {
    chord: profile.chord,
    chords: Object.fromEntries(profile.chords),
    grid: Object.fromEntries(profile.grid),
    piecesChord: profile.eyeChord,
    eyeGrid: Object.fromEntries(profile.eyeGrid),
    mouthLod: {
      chord: profile.mouth.chord,
      ...(profile.mouth.collarColumns === undefined
        ? {}
        : { collarColumns: profile.mouth.collarColumns }),
      ...(profile.mouth.collarRows === undefined
        ? {}
        : { collarRows: profile.mouth.collarRows }),
      ...(profile.mouth.chords === undefined
        ? {}
        : { chords: Object.fromEntries(profile.mouth.chords) }),
      ...(profile.mouth.grid === undefined
        ? {}
        : { grid: Object.fromEntries(profile.mouth.grid) }),
      ...(profile.mouth.crownGrid === undefined
        ? {}
        : { crownGrid: profile.mouth.crownGrid }),
      ...(profile.mouth.gumGrid === undefined
        ? {}
        : { gumGrid: profile.mouth.gumGrid }),
      ...(profile.mouth.tongueGrid === undefined
        ? {}
        : { tongueGrid: profile.mouth.tongueGrid }),
    },
    construction: profile.construction,
  };
}
