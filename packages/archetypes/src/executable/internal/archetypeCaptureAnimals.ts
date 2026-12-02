import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import { EquineHarness } from "../../animals/equine/EquineHarness";
import { EquineSaddle } from "../../animals/equine/EquineSaddle";
import type { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import { archetypeCaptureSubject } from "./archetypeCaptureSubject";

/*
 * Canonical coarse rig poses with their carried tack and contact marks.
 * Returns: Rest, neck-turn and head-turn views of the same seeded horse with
 * riding and harness tack.
 */
export function archetypeCaptureAnimals(): Readonly<
  Record<string, archetypeCaptureCatalog.ISubject>
> {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({ tack: "both" }, 12);
  const bones: Set<string> = new Set(
    AutoMovieArchetypeQuadrupedSkeleton.prepareOf(horse)(horse).bones.map(
      (
        bone: ReturnType<
          ReturnType<typeof AutoMovieArchetypeQuadrupedSkeleton.prepareOf>
        >["bones"][number],
      ): string => bone.bone,
    ),
  );
  const parts: Record<string, AutoMovieArchetypeQuadrupedBody.Bone> = {};
  const contacts: Record<string, AutoMovieArchetypeQuadrupedBody.Bone> = {};
  const head: Set<string> = new Set([
    ...EquineHarness.HEAD,
    ...EquineSaddle.HEAD,
  ]);
  for (const part of horse.parts)
    if (!bones.has(part.id))
      parts[part.id] = head.has(part.id) ? "head" : "trunk";
  for (const contact of horse.affordances) contacts[contact.id] = "trunk";

  /*
   * An authored test angle isolates each axial control without changing the
   * rest input.
   */
  function turn(
    bone: AutoMovieArchetypeQuadrupedBody.Bone,
  ): ReturnType<typeof AutoMovieArchetypeHorse.create> {
    const joints: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">[] =
      [];
    joints[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]] = {
      flexion: 20,
      abduction: 0,
      twist: 0,
    };
    return AutoMovieArchetypeQuadrupedSkeleton.pose(
      horse,
      joints,
      parts,
      contacts,
    );
  }
  const subject: archetypeCaptureCatalog.ISubject =
    archetypeCaptureSubject.still({
      "horse-rest": horse,
      "horse-neck": turn("neck"),
      "horse-head": turn("head"),
    });
  return {
    "animal-skeleton": {
      ...subject,
      members: subject.members.map(
        (
          member: archetypeCaptureCatalog.IMember,
        ): archetypeCaptureCatalog.IMember => ({ ...member, reference: horse }),
      ),
    },
  };
}
