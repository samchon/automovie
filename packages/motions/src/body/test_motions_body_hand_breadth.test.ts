import { AutoMovieEngineKinematics } from "@automovie/engine";
import {
  AutoMovieHumanArmConstruction,
  AutoMovieHumanBodyAnatomy,
  AutoMovieHumanCanonicalBody,
} from "@automovie/human";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieMotionHumanBody } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionHumanBody } from "../../../../test/src/support/human/motionHumanBody";
import { nclose } from "../../../../test/src/features/internal/nclose";
import type { IMotionHumanPerson } from "../../../../test/src/support/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../../../test/src/support/people/MOTION_HUMAN_PEOPLE";

/**
 * `IAutoMovieBodyMeasure.handBreadth` is the hand's breadth across its
 * metacarpal heads as the body's own arm identity sets it
 * (`IAutoMovieHumanCanonicalBody.IBody.anthropometry`, taken in by
 * `AutoMovieMotionHumanBody.create`), never read off the rig with a ratio.
 *
 * Scenarios:
 *
 * 1. An average man whose hands are measured at 84 mm (left) and 90 mm (right)
 *    reads exactly their mean, 87 mm.
 * 2. Every person of the sweep is prepared with its own identity's breadth,
 *    which the body takes as it is (scenario 1): the mean of its
 *    measured hands, a hand without a measure taking the breadth its body
 *    predicts from stature and hand circumference
 *    (`AutoMovieHumanArmConstruction.expected`); each lies inside the adult
 *    range of 65 to 105 mm (ANSUR II hand breadth, both sexes' 1st to 99th
 *    percentiles).
 * 3. The same rigs measured without an identity (the engine's measure, which a
 *    body created without one reads) fall back to the hand's colliders across
 *    the knuckle line, which read wider than the identity, by less than 10 %:
 *    the collider is the palm's round girth cylinder, not its flattened
 *    knuckle row.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the measured hands, the predicted breadth per person and the wide collider fallback.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares real bodies through the public human and motions owners and reads their measure.
 * @evidence contracts/development/testing.md#independent-expectations Given breadths must come back as their mean, read here from each person's own parameters; an unmeasured hand's identity is the arm construction's prediction from the person's resolved measures; ANSUR II bounds an adult's hand breadth.
 */
export function test_motions_body_hand_breadth(): void {
  // 1. Measured hands.
  const average: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  function hand(
    breadth: number,
  ): NonNullable<
    NonNullable<IAutoMovieHumanParameters["extremities"]>["hands"]
  >["left"] {
    return {
      handLength: 193,
      palmLength: 109,
      thumbLength: 63,
      handBreadth: breadth,
    };
  }
  const measured: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(
      {
        ...average.params,
        extremities: {
          ...average.params.extremities,
          hands: { left: hand(84), right: hand(90) },
        },
      },
      { mass: average.mass, id: "measured-hands" },
    );
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    measured.skeleton,
    measured.profile,
    measured.anthropometry,
  );
  TestValidator.predicate(
    `measured hands of 84 and 90 mm read their mean (${body.measure.handBreadth} m)`,
    nclose(body.measure.handBreadth, 0.087, 1e-12),
  );

  // 2-3. The sweep's own identities, and the wide collider fallback.
  const read: string[] = [];
  const wrong: string[] = [];
  for (const name of motionHumanBody.SWEEP) {
    const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE[name];
    const measures: IAutoMovieHumanBodyMeasures =
      AutoMovieHumanBodyAnatomy.resolve(person.params);
    // Each hand's measured breadth, or the breadth the body predicts.
    const unmeasured: number = AutoMovieHumanArmConstruction.expected(
      measures.stature,
      measures.handCircumference,
      1,
    ).breadth;
    const hands: NonNullable<
      IAutoMovieHumanParameters["extremities"]
    >["hands"] = person.params.extremities?.hands;
    const predicted: number =
      ((hands?.left?.handBreadth ?? unmeasured) +
        (hands?.right?.handBreadth ?? unmeasured)) /
      2 /
      1000;
    const prepared: IAutoMovieHumanCanonicalBody.IBody =
      AutoMovieHumanCanonicalBody.prepare(person.params, {
        mass: person.mass,
        id: name,
      });
    // The body takes the identity's breadth as it is (scenario 1); the rig's
    // own measure is the fallback a body without an identity reads.
    const own: number = prepared.anthropometry.handBreadth;
    const fallback: number =
      AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(
        prepared.skeleton,
        prepared.profile,
      ).handBreadth;
    read.push(
      `${name} ${(own * 1000).toFixed(1)}/${(fallback * 1000).toFixed(1)}`,
    );
    if (
      !nclose(own, predicted, 1e-12) ||
      own < 0.065 ||
      own > 0.105 ||
      !(fallback > own && fallback < 1.1 * own)
    )
      wrong.push(name);
  }
  TestValidator.equals(
    `each person reads its own predicted breadth, the colliders wider (${read.join(", ")} mm)`,
    wrong,
    [],
  );
}
