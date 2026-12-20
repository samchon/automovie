import { AutoMovieGeometryBoneIndex, AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  type AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkEverydayScenes } from "../../checks/checkEverydayScenes";
import { checkPickupTakes } from "../../checks/checkPickupTakes";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkWheelService } from "../../checks/checkWheelService";

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/** A digit part and its chain: the side and the digit it belongs to. */
const DIGIT: RegExp = /^(left|right)(Thumb|Index|Middle|Ring|Little)/u;

/**
 * Hand tools whose wrist is fitted on a fixed base, and the instruments whose
 * digits are fitted to keys and strings, on every take with the whole cast,
 * every preceding action and every obstacle the scene stages.
 *
 * Scenarios:
 *
 * 1. Fingers, every take: the writer takes the pen and the phone up clear of
 *    her body and keeps each in hand; the pen lands on the paper and turns in
 *    the regrasp, the piano key moves, the guitar rests on the thigh and the
 *    thumb reaches the held screen, as the scene check reads them.
 * 2. Fingers, every take: no digit of a playing hand passes into another digit
 *    of the same hand deeper than the play's own touch default, as its
 *    certificate (FCL conservative advancement over cross-digit pairs) claims;
 *    an index tip moved onto the middle tip must fail the same reading.
 * 3. Wheel service, every take: the mechanic takes the wrench up from the
 *    ground clear of his body twice and keeps it in hand to each set-down, and
 *    the service sequence reads as the scene check reads it.
 */
describe("fixed-base tool and instrument fits on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`fingers take ${take}: the writer keeps pen and phone and every contact reads`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play("fingers", take);
      const { performance } = played;
      const [pen, phone] = checkPickupTakes.clear(performance, "wri");
      assert.ok(pen && phone, "the writer takes the pen and the phone up");
      checkPickupTakes.keep(performance, pen, "pen");
      checkPickupTakes.keep(performance, phone, "phone");
      const found: checkSceneTakes.IReader | undefined = checkEverydayScenes.READERS.find(
        (candidate) => candidate.scene === "fingers",
      );
      assert.ok(found);
      found.read(played);
      for (const subject of ["pia", "gui"]) {
        const plays = performance.segments(subject).filter(({ name }) => name === "play");
        assert.ok(plays.length > 0, `${subject} plays`);
        for (const segment of plays) apart(performance, subject, segment);
      }
    });

  for (const take of [0, 1, 2, 3])
    test(`wheel-service take ${take}: the mechanic keeps the wrench through both turns and the service reads`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play("wheel-service", take);
      const entries = checkPickupTakes.clear(played.performance, "mechanic");
      assert.equal(entries.length, 2, "the wrench is taken up for the loosening and the tightening");
      for (const entry of entries) {
        const custody = checkPickupTakes.keep(played.performance, entry, "wrench");
        const turning = played.performance.segments("mechanic").find(
          ({ name, offset }) => name === "turnFastener" && offset >= entry.offset,
        );
        assert.ok(turning && custody.released >= turning.end, "the wrench is held through its turn");
      }
      checkWheelService.read(played);
    });
});

/**
 * Check that the digits of each playing hand stay apart through one play, and
 * that the same reading sees an index tip moved onto the middle tip.
 */
function apart(
  performance: AutoMovieMotionHumanPerformance,
  subject: string,
  segment: IAutoMovieMotionHumanSegment,
): void {
  const { body } = segment.context;
  const touch: number = Number(AutoMovieMotionHumanDefaults.entries()["contact.touch"].value);
  const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
  const digits: IAutoMovieMotionHumanColliders.ISegment[] = body.colliders.segments.filter(({ bone }) => DIGIT.test(bone));
  const chain = (bone: string): string => DIGIT.exec(bone)![0]!;
  const side = (bone: string): string => DIGIT.exec(bone)![1]!;
  const pairs = digits.flatMap((a, i) =>
    digits.slice(i + 1)
      .filter((b) => side(a.bone) === side(b.bone) && chain(a.bone) !== chain(b.bone))
      .map((b) => ({
        a: a.bone,
        b: b.bone,
        distances: a.shapes.flatMap((x) => b.shapes.map((y) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(x, y))),
      })),
  );
  assert.ok(pairs.length > 0, `${subject}'s digits have cross-digit pairs`);
  const least = (bones: IAutoMovieResolvedBones): { gap: number; a: string; b: string } => {
    const frames: Map<string, IAutoMovieMotionHumanColliders.IPlaced["pose"]> = new Map(
      place(bones).map((placed): [string, IAutoMovieMotionHumanColliders.IPlaced["pose"]] => [placed.bone, placed.pose]),
    );
    let worst = { gap: Infinity, a: "", b: "" };
    for (const { a, b, distances } of pairs) {
      const x = frames.get(a);
      const y = frames.get(b);
      if (x === undefined || y === undefined) continue;
      for (const distance of distances) {
        const gap: number = distance(x, y);
        if (gap < worst.gap) worst = { gap, a, b };
      }
    }
    return worst;
  };
  const bones = performance.bones(subject);
  for (const t of checkPickupTakes.times(segment.offset, segment.end)) {
    const { gap, a, b } = least(bones(t));
    assert.ok(gap >= -touch, `${subject}'s ${a} passes ${-gap} m into ${b} at ${t} s`);
  }
  // The reading is not blind: the index tip set on the middle tip overlaps.
  for (const hand of ["left", "right"] as const) {
    const posed: IAutoMovieResolvedBones = bones(segment.offset);
    const moved: (IAutoMovieResolvedBone | undefined)[] = [...posed];
    const index: number = AutoMovieGeometryBoneIndex[`${hand}IndexDistal`];
    const middle: IAutoMovieResolvedBone = posed[AutoMovieGeometryBoneIndex[`${hand}MiddleDistal`]]!;
    moved[index] = { ...posed[index]!, worldPosition: middle.worldPosition, worldRotation: middle.worldRotation };
    assert.ok(least(moved).gap < -touch, `${subject}'s ${hand} index tip on the middle tip is read as overlapping`);
  }
}
