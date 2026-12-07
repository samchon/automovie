import { AutoMovieArchetypeCamel } from "../../animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createMovingArchetypeCaptureSubject } from "./capture-subjects/createMovingArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The eight canonical coarse quadrupeds and the missing smaller-equid walks.
 *
 * @returns A named eight-kind panel and pony/donkey/mule walk consumers.
 */
export function archetypeCaptureQuadrupeds(): Readonly<
  Record<string, IArchetypeCaptureSubject>
> {
  const animals: Record<string, AutoMovieArchetype> = {
    horse: AutoMovieArchetypeHorse.create({ tack: "both" }),
    pony: AutoMovieArchetypePony.create({ tack: "both" }),
    donkey: AutoMovieArchetypeDonkey.create({ tack: "both" }),
    mule: AutoMovieArchetypeMule.create({ tack: "both" }),
    dog: AutoMovieArchetypeDog.create({
      ...AutoMovieArchetypeDog.REFERENCE,
      cohort: "pet",
      tempo: 0,
    }),
    ox: AutoMovieArchetypeOx.create(AutoMovieArchetypeOx.REFERENCE),
    camel: AutoMovieArchetypeCamel.create(AutoMovieArchetypeCamel.REFERENCE),
    deer: AutoMovieArchetypeDeer.create(AutoMovieArchetypeDeer.REFERENCE),
  };
  const entries: Record<string, IArchetypeCaptureSubject> = {
    "canonical-quadrupeds": createStillArchetypeCaptureSubject(animals),
  };
  for (const name of ["pony", "donkey", "mule"] as const) {
    const animal: AutoMovieArchetype = animals[name]!;
    entries[`ride-${name}-walk`] = createMovingArchetypeCaptureSubject(
      name,
      AutoMovieArchetypeQuadruped.ride(
        animal,
        {
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 8 }],
          cruise: 1.2,
          startSpeed: 1.2,
          endSpeed: 1.2,
        },
        "walk",
      ),
      animal,
    );
  }
  return entries;
}
