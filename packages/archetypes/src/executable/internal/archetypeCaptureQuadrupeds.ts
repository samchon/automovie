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
          ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment.both, mass: 665,
        }),
        pony: AutoMovieArchetypePony.create({
          ...EQUID_INPUTS.pony, tack: EQUID_INPUTS.equipment.both, mass: 245,
        }),
        donkey: AutoMovieArchetypeDonkey.create({
          ...EQUID_INPUTS.donkey, tack: EQUID_INPUTS.equipment.both, mass: 375,
        }),
        mule: AutoMovieArchetypeMule.create({
          ...EQUID_INPUTS.mule, tack: EQUID_INPUTS.equipment.both, mass: 305,
        }),
        dog: AutoMovieArchetypeDog.create({
            ...AutoMovieArchetypeDog.REFERENCE,
            cohort: "pet",
          }),
        ox: AutoMovieArchetypeOx.create({ ...AutoMovieArchetypeOx.REFERENCE }),
        camel: AutoMovieArchetypeCamel.create({ ...AutoMovieArchetypeCamel.REFERENCE }),
        deer: AutoMovieArchetypeDeer.create({ ...AutoMovieArchetypeDeer.REFERENCE }),
      }),
  };
}
