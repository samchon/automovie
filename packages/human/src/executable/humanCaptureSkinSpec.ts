import { HUMAN_F1_CONSTRUCTION_PARAMS } from "../internal/native-body/f1/HUMAN_F1_CONSTRUCTION_PARAMS";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { humanCaptureSkinOptions } from "./capture/humanCaptureSkinOptions";
import { f1SpecimenDigest } from "./f1SpecimenDigest";

/**
 * Keep posed captures and archive lookups at the reference resolution.
 *
 * The body and eyes use the original one-millimetre chord. Omitting grid
 * and mouth overrides preserves the construction's native sampling.
 */
export function humanCaptureSkinSpec(
  revision: string,
  pose: string,
): IHumanSkinPreparationSpec {
  return {
    revision,
    construction: HUMAN_F1_CONSTRUCTION_PARAMS,
    chord: 0.001,
    piecesChord: 0.001,
    ...humanCaptureSkinOptions(pose),
    specimenDigest: f1SpecimenDigest(),
  };
}
