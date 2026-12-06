import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildOxBody } from "./buildOxBody";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_LIMB_SEGMENTS } from "./OX_LIMB_SEGMENTS";

/** The lateral inset of a track built at a construction inset. */
function inset(track: AutoMovieArchetypeQuadrupedBody.ITrack): number {
  assert.ok("inset" in track, "a track at a construction inset");
  return track.inset;
}

describe("buildOxBody", (): void => {
  test("transfers the FH limb proportions to the Kathani height", (): void => {
    // Each FH length over the FH height: the Kathani height cancels.
    const body = buildOxBody();
    const [fa, fb, fc, fd] = body.lengths.fore;
    const [ha, hb, hc, hd] = body.lengths.hind;
    for (const [value, segment] of [
      [fa, OX_LIMB_SEGMENTS.fore[0]],
      [fb, OX_LIMB_SEGMENTS.fore[1]],
      [fc, OX_LIMB_SEGMENTS.fore[2]],
      [ha, OX_LIMB_SEGMENTS.hind[0]],
      [hb, OX_LIMB_SEGMENTS.hind[1]],
      [hc, OX_LIMB_SEGMENTS.hind[2]],
    ])
      assert.ok(Math.abs(value - segment / OX_LIMB_SEGMENTS.withers) < 1e-15);
    assert.ok(Math.abs(fd - 0.1) < 1e-15);
    assert.ok(Math.abs(hd - 0.1) < 1e-15);
  });

  test("reads the survey's girth, body and face directly", (): void => {
    const body = buildOxBody();
    const h: number = OX_BODY_MEASURES.withers;
    assert.ok(Math.abs(body.buttock - OX_BODY_MEASURES.body / h) < 1e-15);
    assert.ok(
      Math.abs(body.head.radius - OX_BODY_MEASURES.headWidth / h / 2) < 1e-15,
    );
    // The neck cylinder's radius is 0.65 of the forehead width.
    assert.ok(
      Math.abs(body.neck.radius - (0.65 * OX_BODY_MEASURES.headWidth) / h) < 1e-15,
    );
  });

  test("scales only the lateral inset with an admitted instance height", (): void => {
    const reference = buildOxBody();
    const doubled = buildOxBody(2 * OX_BODY_MEASURES.withers);
    assert.deepEqual(doubled.lengths, reference.lengths);
    assert.ok(Math.abs(inset(doubled.track) - 2 * inset(reference.track)) < 1e-15);
    assert.throws((): unknown => buildOxBody(0), RangeError);
  });
});
