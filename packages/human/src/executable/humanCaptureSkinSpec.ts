import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { readHumanCapturePerson } from "./capture/readHumanCapturePerson";
import { serializeHumanMasterLodProfile } from "./serializeHumanMasterLodProfile";

/** Shared display sampling for native and registered inspection, in metres. */
export const HUMAN_REFERENCE_SAMPLING = { chord: 0.001, piecesChord: 0.001 } as const;

/**
 * Keep posed captures and archive lookups at the reference resolution.
 *
 * The body and eyes use the original one-millimetre chord. Omitting grid
 * and mouth overrides preserves the construction's native sampling. Every
 * pose shares one preparation except that the pre-contact survey disables
 * contact projection.
 */
export function humanCaptureSkinSpec(
  revision: string,
  pose: string,
  detail: "reference" | "master" = "reference",
): IHumanSkinPreparationSpec {
  const person = readHumanCapturePerson(revision);
  return {
    revision,
    ...(detail === "master"
      ? serializeHumanMasterLodProfile(person.masterLod())
      : { construction: person.assembly.params, ...HUMAN_REFERENCE_SAMPLING }),
    contact: pose !== "contact-matrix-before",
    specimenDigest: person.assembly.sourceDigest(),
  };
}
