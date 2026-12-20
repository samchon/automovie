import type { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../../models/animals/equine/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * Eight kinds of four-legged animal standing side by side.
 *
 * @returns The panel by its subject name.
 */
export function archetypeCaptureQuadrupeds(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    "canonical-quadrupeds": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
      createStillArchetypeCaptureSubject(compiler, {
        horse: AutoMovieArchetypeHorse.create({
          ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.both, mass: 665,
        }),
        pony: AutoMovieArchetypePony.create({
          ...EQUID_INPUTS.pony, ...EQUID_INPUTS.equipment.both, mass: 245,
        }),
        donkey: AutoMovieArchetypeDonkey.create({
          ...EQUID_INPUTS.donkey, ...EQUID_INPUTS.equipment.both, mass: 375,
        }),
        mule: AutoMovieArchetypeMule.create({
          ...EQUID_INPUTS.mule, ...EQUID_INPUTS.equipment.both, mass: 305,
        }),
        dog: AutoMovieArchetypeDog.create({ location: { file: "src/executable/internal/archetypeCaptureQuadrupeds.ts", line: 29, column: 14 },
            ...AutoMovieArchetypeDog.REFERENCE,
            cohort: "pet", tempo: 0,
          }),
        ox: AutoMovieArchetypeOx.create({ location: { file: "src/executable/internal/archetypeCaptureQuadrupeds.ts", line: 33, column: 13 },  ...AutoMovieArchetypeOx.REFERENCE, tempo: 0 }),
        camel: AutoMovieArchetypeCamel.create({ location: { file: "src/executable/internal/archetypeCaptureQuadrupeds.ts", line: 34, column: 16 },  ...AutoMovieArchetypeCamel.REFERENCE, tempo: 0 }),
        deer: AutoMovieArchetypeDeer.create({ location: { file: "src/executable/internal/archetypeCaptureQuadrupeds.ts", line: 35, column: 15 },  ...AutoMovieArchetypeDeer.REFERENCE, tempo: 0 }),
      }),
  };
}
