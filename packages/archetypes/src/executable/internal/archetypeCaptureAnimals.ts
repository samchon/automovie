import type { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * A seeded horse at rest with its riding and harness tack and contact marks.
 *
 * @returns The horse's panel.
 */
export function archetypeCaptureAnimals(compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject {
  return createStillArchetypeCaptureSubject(compiler, {
    "horse-rest": AutoMovieArchetypeHorse.create({
      ...EQUID_INPUTS.horse,
      ...EQUID_INPUTS.equipment.both,
      location: { file: "src/executable/internal/archetypeCaptureAnimals.ts", line: 13, column: 19 },
    }, 12),
  });
}
