import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildDogBody } from "./buildDogBody";
import type { DogCohort } from "./DogCohort";
import { measureDogNeckLength } from "./measureDogNeckLength";

describe("measureDogNeckLength", (): void => {
  const cohorts: DogCohort[] = ["pet", "show", "sled"];

  test("runs from the neck's root to the poll at the cohort's shares of the withers height", (): void => {
    for (const cohort of cohorts) {
      const body: AutoMovieArchetypeQuadrupedBody.IBody = buildDogBody(cohort);
      const h: number = 0.6;
      // The root sits `neck.root` below the back; the poll `poll.rise` above it and `poll.ahead` before it.
      const expected: number = h * Math.hypot(body.neck.root + body.head.poll.rise, body.head.poll.ahead);
      assert.ok(Math.abs(measureDogNeckLength(cohort, { withersHeight: h, girth: 0.7 }) - expected) <= 1e-12, cohort);
    }
  });

  test("scales with the withers height", (): void => {
    const short: number = measureDogNeckLength("pet", { withersHeight: 0.3, girth: 0.4 });
    const tall: number = measureDogNeckLength("pet", { withersHeight: 0.9, girth: 1.2 });
    assert.ok(Math.abs(tall / short - 3) <= 1e-12);
  });
});
