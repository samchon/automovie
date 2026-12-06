import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieBone,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanFixture } from "../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieEngineKinematics.measureAutoMovieHumanoidBody` reads every height
 * above the floor at Y = 0 and every length and extent from the rig itself,
 * and a rig's hand breadth from the hand's own colliders across its knuckle
 * line.
 *
 * The rig and profile come from the canonical people (`humanFixture`).
 *
 * Scenarios:
 *
 * 1. For the average man and the small woman, the rig and its profile raised
 *    0.25 m measure every height 0.25 m higher, and every length, spacing,
 *    breadth, radius and the mass as at rest.
 * 2. The measured ankle height is the mean neutral altitude of the two foot
 *    segments and lies above the floor and below the hips.
 * 3. The collider hand breadth errs wide of the identity's skin measure by at
 *    most the round palm cylinder's excess over the flattened knuckle row, and
 *    never narrow.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the floor's role in heights, the lift's split between heights and the rest, and the hand breadth's one-sided bound.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public measure on the stored average man and small woman and on the same rig and profile raised by a quarter metre.
 * @evidence contracts/development/testing.md#independent-expectations A rigid lift moves joints and colliders together, so a height above a fixed floor grows by the lift and nothing else changes, to rounding. The ankle height is compared with the fixture's measure, recorded once by `recordTestFixtures`. The hand bound compares with the identity's recorded skin breadth (`anthropometry.handBreadth`): a palm cylinder a hand circumference over pi across is wider than the knuckle row, by under a tenth.
 */
export async function test_engine_kinematics_measure_humanoid_body_floor(): Promise<void> {
  for (const name of humanFixture.NAMES) {
    const person: IHumanFixture = await humanFixture(name);
    const rest: IAutoMovieBodyMeasure =
      AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(
        person.skeleton,
        person.profile,
      );

    // 1. A rigid lift raises the heights and leaves everything else.
    const raised: IAutoMovieBodyMeasure =
      AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(
        {
          ...person.skeleton,
          bones: person.skeleton.bones.map(
            (bone: IAutoMovieBone): IAutoMovieBone =>
              bone.parent === null
                ? {
                    ...bone,
                    rest: {
                      ...bone.rest,
                      translation: {
                        ...bone.rest.translation,
                        y: bone.rest.translation.y + LIFT,
                      },
                    },
                  }
                : bone,
          ),
        },
        {
          ...person.profile,
          segments: person.profile.segments.map(
            (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
              ...segment,
              neutral: {
                ...segment.neutral,
                position: {
                  ...segment.neutral.position,
                  y: segment.neutral.position.y + LIFT,
                },
              },
            }),
          ),
        },
      );
    for (const key of Object.keys(rest) as (keyof IAutoMovieBodyMeasure)[]) {
      const a: unknown = rest[key];
      const b: unknown = raised[key];
      if (typeof a !== "number" || typeof b !== "number") continue;
      const shift: number = HEIGHTS.has(key) ? LIFT : 0;
      TestValidator.predicate(
        `${name}: ${key} raised reads its rest value plus ${shift} m`,
        nclose(b, a + shift, ROUNDING),
      );
    }

    // 2. The ankle height above the floor.
    const leftFoot: IAutoMoviePhysicalSegment = person.profile.segments.find(
      ({ bone }: IAutoMoviePhysicalSegment): boolean => bone === "leftFoot",
    )!;
    const rightFoot: IAutoMoviePhysicalSegment = person.profile.segments.find(
      ({ bone }: IAutoMoviePhysicalSegment): boolean => bone === "rightFoot",
    )!;
    const ankleHeight: number =
      (leftFoot.neutral.position.y + rightFoot.neutral.position.y) / 2;
    TestValidator.predicate(
      `${name}: the measure reads the neutral foot height`,
      nclose(rest.ankleHeight, ankleHeight, ROUNDING),
    );
    TestValidator.predicate(
      `${name}: the ankle stands above the floor and below the hips`,
      rest.ankleHeight > 0 && rest.ankleHeight < rest.hipHeight,
    );

    // 3. The collider hand breadth is wide of the skin measure, within a tenth.
    const skin: number = person.anthropometry.handBreadth;
    TestValidator.predicate(
      `${name}: collider hand breadth errs wide of the skin's by under a tenth`,
      rest.handBreadth >= skin && rest.handBreadth <= 1.1 * skin,
    );
  }
}

/* The rigid lift, metres. */
const LIFT: number = 0.25;

/* Rounding of a value read across a quarter-metre lift, metres. */
const ROUNDING: number = 1e-12;

/* The measures that are heights above the floor. */
const HEIGHTS: ReadonlySet<keyof IAutoMovieBodyMeasure> = new Set([
  "stature",
  "hipHeight",
  "waistHeight",
  "chestHeight",
  "neckHeight",
  "headHeight",
  "eyeHeight",
  "shoulderHeight",
  "ankleHeight",
] as const);
