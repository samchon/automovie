import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * A seeded horse at rest with its riding and harness tack and contact marks.
 *
 * @returns The horse's panel.
 */
export function archetypeCaptureAnimals(): IArchetypeCaptureSubject {
  return createStillArchetypeCaptureSubject({
    "horse-rest": requireArchetypeFixture(
      AutoMovieArchetypeHorse.create({ tack: "both" }, 12),
    ),
  });
}
