import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildCamelBody } from "./buildCamelBody";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_COHORTS_NAMES } from "./CAMEL_COHORTS_NAMES";
import { CAMEL_LIMB_SEGMENTS } from "./CAMEL_LIMB_SEGMENTS";

/** The lateral inset of a track built at a construction inset. */
function inset(track: AutoMovieArchetypeQuadrupedBody.ITrack): number {
  assert.ok("inset" in track, "a track at a construction inset");
  return track.inset;
}

describe("buildCamelBody", (): void => {
  test("keeps the Egyptian limb ratios to the pooled height for every morphotype", (): void => {
    const pooled: number =
      CAMEL_COHORTS_MEASURES["mauritanian-adult-female"].withers;
    for (const cohort of CAMEL_COHORTS_NAMES) {
      const body = buildCamelBody(undefined, cohort);
      for (const [actual, segments] of [
        [body.lengths.fore, CAMEL_LIMB_SEGMENTS.fore],
        [body.lengths.hind, CAMEL_LIMB_SEGMENTS.hind],
      ] as const) {
        const [a, b, c, d] = actual;
        const [sa, sb, sc, sd] = segments;
        for (const [value, segment] of [
          [a, sa],
          [b, sb],
          [c, sc],
          [d, sd],
        ])
          assert.ok(Math.abs(value - segment / pooled) < 1e-15, cohort);
      }
    }
  });

  test("hangs the authored tail at 0.3 of the height, 75° below the back", (): void => {
    for (const cohort of CAMEL_COHORTS_NAMES) {
      const body = buildCamelBody(undefined, cohort);
      const length: number = Math.hypot(body.tail.drop, body.tail.back);
      assert.ok(Math.abs(length - 0.3) < 1e-15, cohort);
      assert.ok(
        Math.abs(Math.atan2(body.tail.drop, body.tail.back) - (75 * Math.PI) / 180) <
          1e-14,
        cohort,
      );
    }
  });

  test("scales only the lateral inset with an admitted instance height", (): void => {
    const reference = buildCamelBody();
    const doubled = buildCamelBody(
      2 * CAMEL_COHORTS_MEASURES["mauritanian-adult-female"].withers,
    );
    assert.deepEqual(doubled.lengths, reference.lengths);
    assert.ok(Math.abs(inset(doubled.track) - 2 * inset(reference.track)) < 1e-15);
  });
});
