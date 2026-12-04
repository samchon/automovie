import type {
  IAutoMovieJointPose,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import * as EquineHarness from "../../internal/equine-equipment/EquineHarness";
import * as EquineSaddle from "../../internal/equine-equipment/EquineSaddle";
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
  const head: readonly string[] = [...EquineHarness.HEAD, ...EquineSaddle.HEAD];
  // The carrier of each part and contact at its place; a bone part has none.
  const parts: (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[] =
    horse.parts.map(
      (part: IAutoMovieModelPart): AutoMovieArchetypeQuadrupedBody.Bone | undefined =>
        bones.has(part.id)
          ? undefined
          : head.includes(part.id)
            ? "head"
            : "trunk",
    );
  const contacts: AutoMovieArchetypeQuadrupedBody.Bone[] =
    horse.affordances.map((): AutoMovieArchetypeQuadrupedBody.Bone => "trunk");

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
