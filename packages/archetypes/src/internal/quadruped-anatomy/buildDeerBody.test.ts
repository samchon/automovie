import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildDeerBody } from "./buildDeerBody";
import { DEER_COHORTS_MEASURES } from "./DEER_COHORTS_MEASURES";
import { DEER_COHORTS_NAMES } from "./DEER_COHORTS_NAMES";
import { DEER_COHORTS_SKELETONS } from "./DEER_COHORTS_SKELETONS";

/** The lateral inset of a track built at a construction inset. */
function inset(track: AutoMovieArchetypeQuadrupedBody.ITrack): number {
  assert.ok("inset" in track, "a track at a construction inset");
  return track.inset;
}

describe("buildDeerBody", (): void => {
  test("divides the same-sex skeleton by that sex's body height", (): void => {
    for (const cohort of DEER_COHORTS_NAMES) {
      const body = buildDeerBody(undefined, cohort);
      const height: number = DEER_COHORTS_MEASURES[cohort].withers;
      const bone = DEER_COHORTS_SKELETONS[cohort];
      const [fa, fb, fc, fd] = body.lengths.fore;
      const [ha, hb, hc, hd] = body.lengths.hind;
      for (const [value, measured] of [
        [fa, bone.fore[0]],
        [fb, bone.fore[1]],
        [fc, bone.fore[2]],
        [ha, bone.hind[0]],
        [hb, bone.hind[1]],
        [hc, bone.hind[2]],
      ])
        assert.ok(Math.abs(value - measured / height) < 1e-15, cohort);
      // The unmeasured fourth bars are the authored 0.11 of the height.
      assert.ok(Math.abs(fd - 0.11) < 1e-15, cohort);
      assert.ok(Math.abs(hd - 0.11) < 1e-15, cohort);
      // The skull capsule is the measured skull width across.
      assert.ok(Math.abs(body.head.radius - bone.headWidth / height / 2) < 1e-15);
    }
  });

  test("carries the authored 0.34-height neck at 45° above its root drop", (): void => {
    const body = buildDeerBody();
    assert.ok(
      Math.abs(body.head.poll.ahead - 0.34 * Math.cos(Math.PI / 4)) < 1e-15,
    );
    assert.ok(
      Math.abs(body.head.poll.rise - (0.34 * Math.sin(Math.PI / 4) - 0.1)) < 1e-15,
    );
    assert.equal(body.neck.root, 0.1);
  });

  test("scales only the lateral inset with an admitted instance height", (): void => {
    const reference = buildDeerBody(undefined, "boso-adult-female");
    const doubled = buildDeerBody(
      2 * DEER_COHORTS_MEASURES["boso-adult-female"].withers,
      "boso-adult-female",
    );
    assert.deepEqual(doubled.lengths, reference.lengths);
    assert.ok(Math.abs(inset(doubled.track) - 2 * inset(reference.track)) < 1e-15);
  });
});
