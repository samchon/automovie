import { AutoMovieEngineVector3 } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { readQuadrupedJoints } from "../../internal/quadruped-anatomy/readQuadrupedJoints";
import { archetypeCaptureRest } from "./archetypeCaptureRest";
import { archetypeQuadrupedMarks } from "./archetypeQuadrupedMarks";

/**
 * Draw-time support marks follow the actual fitted solids through rest.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the horse and dog rest captures, fitting floor rulers, four sole marks and folded holds.
 * @evidence contracts/development/testing.md#behavioral-verification Samples the real capture subjects and their in-memory mark readers at five film seconds. Checks mark kind, path and finite points and reads the settled limbs' actual proximal vectors.
 * @evidence contracts/development/testing.md#independent-expectations The fixture has four supported feet and one named observed fitting per model. The authored relative vertical bound checks a limb's fold directly from its own measured endpoints.
 */
export function test_archetypes_animals_rest_capture(): void {
  const subjects: ReturnType<typeof archetypeCaptureRest> =
    archetypeCaptureRest();
  for (const [name, fitting] of [
    ["rest-dog", "collar-wall-1"],
    ["rest-horse", "saddle-twist"],
  ] as const) {
    const member = subjects[name]!.members[0]!;
    const anchor: string = `set/${member.name}`;
    const marks: ReturnType<typeof archetypeQuadrupedMarks> =
      archetypeQuadrupedMarks(member.reference);
    for (const seconds of [0, 1, 2.5, 4, 5]) {
      const sample: ReturnType<typeof member.at> = member.at(seconds);
      const observed: ReturnType<typeof marks> = marks(
        sample.archetype,
        anchor,
        sample.goals,
      );
      TestValidator.equals(
        `${name} at ${seconds} has four marked soles`,
        4,
        observed.filter((mark): boolean => mark.kind === "rig/sole").length,
      );
      TestValidator.predicate(
        `${name} at ${seconds} has a vertical floor ruler grounded at y=0 for ${fitting}`,
        observed.some(
          (mark): boolean =>
            mark.path === `${anchor}/rig/floor/${fitting}` &&
            mark.shape.type === "segments" &&
            mark.shape.points.length === 6 &&
            mark.shape.points[1] === 0 &&
            mark.shape.points[0] === mark.shape.points[3] &&
            mark.shape.points[2] === mark.shape.points[5] &&
            mark.shape.points[4]! >= -1e-9,
        ),
      );
    }
    const settled = member.at(2.5).archetype;
    const joints: ReturnType<typeof readQuadrupedJoints> =
      readQuadrupedJoints(settled);
    for (const [limb, [attachment, joint]] of Object.entries(joints.limbs)) {
      const proximal: ReturnType<typeof AutoMovieEngineVector3.subtract> =
        AutoMovieEngineVector3.subtract(joint!, attachment!);
      TestValidator.predicate(
        `${name} ${limb} folds close to the floor during the hold`,
        proximal.y <= 0.2 * AutoMovieEngineVector3.length(proximal),
      );
    }
  }
}
