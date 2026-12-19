import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFracture } from "../../models/core/AutoMovieArchetypeFracture";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * Two models beside the pieces a hit leaves of them: an empty beer bottle,
 * whose whole body is one fragment, and a breaching wall, each of whose
 * breached masonry blocks is one.
 *
 * @returns The subjects by name.
 * @throws {RangeError} If a model does not break at its subject's hit.
 */
export function archetypeCaptureBreakage(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    "fracture-beer-bottle": (): IArchetypeCaptureSubject =>
      captureBreakage(
        requireArchetypeFixture(
          AutoMovieArchetypeDrinkware.create({ kind: "beerBottle", fill: 0 }),
        ),
        { energy: 40, momentum: { x: 0.2, y: 0, z: 0 } },
      ),
    "fracture-wall-breach": (): IArchetypeCaptureSubject =>
      captureBreakage(
        requireArchetypeFixture(
          AutoMovieArchetypeWall.create({
            kind: "full",
            height: 2.5,
            length: 2.4384,
            thickness: 0.2,
            breach: { centre: 0, bottom: 0.8, width: 0.9, height: 0.85 },
            fractureEnergy: 2000,
          }),
        ),
        { energy: 2000, momentum: { x: 0, y: 0, z: -400 } },
      ),
  };
}

/** The intact model, what remains of it and each fragment. */
function captureBreakage(
  archetype: AutoMovieArchetype,
  hit: AutoMovieArchetypeFracture.IHit,
): IArchetypeCaptureSubject {
  const broken: AutoMovieArchetypeFracture.IPieces<string, string> | null =
    requireArchetypeFixture(archetype.broken(hit));
  if (broken === null)
    throw new RangeError(
      `${archetype.archetype} does not break at ${hit.energy} J`,
    );
  const members: Record<string, AutoMovieArchetype> = { intact: archetype };
  if (broken.remainder !== null) members.remainder = broken.remainder;
  for (const piece of broken.fragments)
    members[`fragment-${piece.id}`] = piece.archetype;
  return createStillArchetypeCaptureSubject(members);
}
