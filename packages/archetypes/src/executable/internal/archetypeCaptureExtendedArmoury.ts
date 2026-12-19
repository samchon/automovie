import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/** Museum armour pieces and both siege engines at rest. */
export function archetypeCaptureExtendedArmoury(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    "siege-engines": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(
        archetypeCaptureKinds(
          "siege",
          AutoMovieArchetypeSiegeEngine.KINDS,
          (kind: AutoMovieArchetypeSiegeEngine.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(
              AutoMovieArchetypeSiegeEngine.create({ kind }),
            ),
        ),
      ),
    "armour-pieces": (): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(
        archetypeCaptureKinds(
          "armour",
          AutoMovieArchetypeArmour.KINDS,
          (kind: AutoMovieArchetypeArmour.Kind): AutoMovieArchetype =>
            requireArchetypeFixture(AutoMovieArchetypeArmour.create({ kind })),
        ),
      ),
  };
}
