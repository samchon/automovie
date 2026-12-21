import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { FIREARM_SIEGE_INPUTS } from "../cases/internal/FIREARM_SIEGE_INPUTS";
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
    "siege-engines": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler,
        archetypeCaptureKinds(
          "siege",
          AutoMovieArchetypeSiegeEngine.KINDS,
          (
            kind: AutoMovieArchetypeSiegeEngine.Kind,
          ): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeSiegeEngine.create(
              {
                location: {
                  file: "src/executable/internal/archetypeCaptureExtendedArmoury.ts",
                  line: 24,
                  column: 13,
                },
                ...FIREARM_SIEGE_INPUTS.siege[kind],
              },
              1,
            ),
        ),
      ),
    "armour-pieces": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler,
        archetypeCaptureKinds(
          "armour",
          AutoMovieArchetypeArmour.KINDS,
          // Unworn exhibits. The author supplies the missing shirt depth and
          // specimen gauges independently of the catalogue envelope.
          (kind: AutoMovieArchetypeArmour.Kind): IAutoMovieModelDeclaration =>
            AutoMovieArchetypeArmour.create(
              {
                location: {
                  file: "src/executable/internal/archetypeCaptureExtendedArmoury.ts",
                  line: 45,
                  column: 13,
                },
                id: kind,
                ...(kind === "mail"
                  ? { kind, model: "met34324", depth: 0.25 }
                  : kind === "cuirass"
                    ? { kind, model: "met23084" }
                    : { kind, thickness: 0.0015 }),
              },
              4,
            ),
        ),
      ),
  };
}
