import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedBones } from "@automovie/interface";
import { AutoMovieMotionHumanVerdicts, type AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkSceneTakes } from "./checkSceneTakes";
import { prepareContactTrack } from "./prepareContactTrack";

/** Samples a second for the verdicts and the decoded comparison. */
const RATE: number = 120;

function play(index: number): checkSceneTakes.IPlayed {
  const job: checkSceneTakes.ITakeJob = checkSceneTakes.list(["lifts-and-carries"])[index]!;
  const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
  assert.ok(
    result.success,
    result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
  );
  assert.ok(result.value.performance);
  return { ...result.value, performance: result.value.performance };
}

/**
 * The lifts and carries scene with its whole cast on every published take:
 * the dance lift, the fireman's carry, the help up and the supported walk play
 * together, every action before the walk included.
 */
describe("lifts and carries", () => {
  test.each([0, 1, 2, 3])("every performer holds the physical bounds on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play(index);
    // The squat and rise of the help up precede the walk; the verdicts read
    // the whole film, so an earlier action is held as the walk is.
    const report = AutoMovieMotionHumanVerdicts.read(played.performance, RATE);
    assert.ok(report.clean, AutoMovieMotionHumanVerdicts.describe(report));
  }, 600_000);

  test.each([0, 1, 2, 3])("the helpers' four hands hold the walker in the baked track on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play(index);
    const { performance, baked } = played;
    const track = prepareContactTrack(baked);
    let windows: number = 0;
    for (const helper of ["gia", "hux"]) {
      const walk = performance.segments(helper).find(({ name }) => name === "supportingWalk");
      assert.ok(walk, `${helper} walks the injured walker`);
      const bones: (t: number) => IAutoMovieResolvedBones = performance.bones(helper);
      for (const contact of walk.motion.contacts) {
        if (contact.support.kind !== "person" || contact.support.subject !== "ivo") continue;
        if (contact.part !== "leftHand" && contact.part !== "rightHand") continue;
        ++windows;
        const from: number = walk.offset + contact.start * walk.motion.end;
        const to: number = walk.offset + contact.end * walk.motion.end;
        const bone: number = AutoMovieGeometryBoneIndex[contact.part];
        const decoded: (t: number) => IAutoMovieResolvedBones =
          track.bones(helper, walk.context.body.skeleton.bones, new Set([contact.part]));
        for (let i: number = 0; from + i / RATE <= to; ++i) {
          const time: number = from + i / RATE;
          const error: number = AutoMovieGeometryVector3.distance(
            decoded(time)[bone]!.worldPosition, bones(time)[bone]!.worldPosition,
          );
          // The page draws the decoded hand: it must stay where the
          // performance holds it on the walker, within a contact site.
          assert.ok(
            error <= AutoMovieCoreFilmTolerance.SITE,
            `${helper}.${contact.part} is drawn ${(error * 1000).toFixed(3)} mm from its hold at ${time} s`,
          );
        }
      }
    }
    assert.equal(windows, 4, "two helpers hold the walker with both hands");
  }, 600_000);

  test("the verdicts read a walker sunk into the floor", () => {
    const played: checkSceneTakes.IPlayed = play(0);
    const { performance } = played;
    // The same take with the injured walker drawn 2 cm lower.
    const sunk: AutoMovieMotionHumanPerformance = Object.create(performance, {
      bones: {
        value: (subject: string) => {
          const bones = performance.bones(subject);
          if (subject !== "ivo") return bones;
          return (time: number): IAutoMovieResolvedBones =>
            bones(time).map((bone) => bone === undefined ? bone : {
              ...bone,
              worldPosition: { ...bone.worldPosition, y: bone.worldPosition.y - 0.02 },
            });
        },
      },
    });
    const report = AutoMovieMotionHumanVerdicts.read(sunk, RATE);
    assert.ok(
      report.findings.some(({ subject, check }) => subject === "ivo" && check === "floor"),
      AutoMovieMotionHumanVerdicts.describe(report),
    );
  }, 600_000);
});
