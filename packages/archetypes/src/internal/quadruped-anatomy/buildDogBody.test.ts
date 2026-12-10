import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildDogBody } from "./buildDogBody";
import { DOG_BODY_MEASURES } from "./DOG_BODY_MEASURES";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";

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
      assert.ok(body.stance.fore.every((angle: number): boolean => angle === 0), cohort);
      assert.ok(Math.abs(body.back + body.withers - 1) < 1e-15, cohort);
    }
  });

  test("hangs the hind limb from the hip joint below the tail base, through the tape's patella, onto the hock under the tail base", (): void => {
    const sites = DOG_SKELETON_SITES;
    for (const cohort of COHORTS) {
      const m = DOG_BODY_MEASURES[cohort];
      const h: number = m.withers;
      const body = buildDogBody(cohort);
      const [femur, tibia] = body.lengths.hind;
      const [upper, lower] = body.stance.hind;
      const u: number = (upper * Math.PI) / 180;
      const l: number = (lower * Math.PI) / 180;
      // The patella from the hip, ahead and down, centimetres.
      const patella = { ahead: femur * h * Math.sin(u), down: femur * h * Math.cos(u) };
      // From the tail base, the patella lies the upper hind leg's tape length away.
      const fromBase = { ahead: patella.ahead - sites.hipBehind * h, down: patella.down + sites.hipDrop * h };
      assert.ok(Math.abs(Math.hypot(fromBase.ahead, fromBase.down) - m.upperHind) < 1e-12, cohort);
      // The tibia is the lower hind leg's tape and ends on the hock, under the tail base at the hind foot's height.
      assert.ok(Math.abs(tibia * h - m.lowerHind) < 1e-12, cohort);
      assert.ok(Math.abs(patella.ahead + m.lowerHind * Math.sin(l) - sites.hipBehind * h) < 1e-12, cohort);
      assert.ok(Math.abs(patella.down + m.lowerHind * Math.cos(l) - (m.tailBase - sites.hipDrop * h - m.hindFoot)) < 1e-12, cohort);
      assert.ok(upper > 0 && lower < 0, cohort);
      // The tail's root stands at the tail base's height over the hip.
      assert.ok(Math.abs(body.tail.dock * (m.girth / (2 * Math.PI)) - sites.hipDrop * h) < 1e-12, cohort);
    }
  });

  test("reads every circumference as a circle's radius, c / 2π", (): void => {
    for (const cohort of COHORTS) {
      const m = DOG_BODY_MEASURES[cohort];
      const body = buildDogBody(cohort);
      const radius: number = m.foreCircumference / (2 * Math.PI * m.withers);
      assert.ok(Math.abs(body.tail.radius - radius) < 1e-15, cohort);
      for (const bone of [body.bones.upperLimb, body.bones.lowerLimb, body.bones.cannon, body.bones.pastern])
        assert.ok(Math.abs(bone - radius) < 1e-15, cohort);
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
