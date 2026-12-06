import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildDogBody } from "./buildDogBody";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";

/** The lateral inset of a track built at a construction inset. */
function inset(track: AutoMovieArchetypeQuadrupedBody.ITrack): number {
  assert.ok("inset" in track, "a track at a construction inset");
  return track.inset;
}

const COHORTS = ["pet", "show", "sled"] as const;

describe("buildDogBody", (): void => {
  test("stacks the vertical fore limb and withers apex to the whole height", (): void => {
    for (const cohort of COHORTS) {
      const body = buildDogBody(cohort);
      const [a, b, c, d] = body.lengths.fore;
      assert.ok(Math.abs(a + b + c + d + body.withers - 1) < 1e-15, cohort);
      assert.deepEqual(body.stance.fore, [0, 0, 0, 0]);
      assert.ok(Math.abs(body.back + body.withers - 1) < 1e-15, cohort);
    }
  });

  test("closes the hind triangle from tail base to hind foot by the law of cosines", (): void => {
    for (const cohort of COHORTS) {
      const m = DOG_BODY_MEASURES[cohort];
      const body = buildDogBody(cohort);
      const [upper, lower] = body.stance.hind;
      const u: number = (upper * Math.PI) / 180;
      const l: number = (lower * Math.PI) / 180;
      // Thigh and leg meet at the stifle and stand on the hock's height.
      assert.ok(
        Math.abs(
          m.upperHind * Math.cos(u) +
            m.lowerHind * Math.cos(l) -
            (m.tailBase - m.hindFoot),
        ) < 1e-12,
        cohort,
      );
      assert.ok(
        Math.abs(m.upperHind * Math.sin(u) + m.lowerHind * Math.sin(l)) < 1e-12,
        cohort,
      );
      assert.ok(upper > 0 && lower < 0, cohort);
    }
  });

  test("reads every circumference as a circle's radius, c / 2π", (): void => {
    for (const cohort of COHORTS) {
      const m = DOG_BODY_MEASURES[cohort];
      const body = buildDogBody(cohort);
      const radius: number = m.foreCircumference / (2 * Math.PI * m.withers);
      assert.ok(Math.abs(body.tail.radius - radius) < 1e-15, cohort);
      assert.deepEqual(body.bones, {
        upperLimb: body.tail.radius,
        lowerLimb: body.tail.radius,
        cannon: body.tail.radius,
        pastern: body.tail.radius,
      });
      assert.ok(
        Math.abs(body.neck.radius - m.neck / (2 * Math.PI) / m.withers) < 1e-15,
        cohort,
      );
      assert.ok(
        Math.abs(
          inset(body.track) -
            (m.girth / (2 * Math.PI) - m.chestWidth / 2) / 100,
        ) < 1e-15,
        cohort,
      );
    }
  });
});
