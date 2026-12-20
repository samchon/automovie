import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieCompilerMotion, IAutoMovieResolvedBones } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { describeHumanVerdicts } from "../takes/package/describeHumanVerdicts";
import { readPerformance } from "../takes/package/readPerformance";
import { checkHumanMotion } from "./checkHumanMotion";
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
  const people = result.value.composition.performers.map(({ subject }) => subject);
  const shaped = PlaygroundPerformance.prepare(
    result.value.composition,
    undefined,
    undefined,
    false,
    { keypoints: people, shapes: people, mass: people },
  );
  assert.ok(shaped.success, shaped.success ? undefined : JSON.stringify(shaped.errors));
  return { ...result.value, performance: shaped.value.performance };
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
    const audited = readPerformance.humanVerdicts(played.performance, RATE);
    assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
    assert.ok(audited.value.clean, describeHumanVerdicts(audited.value));
  }, 600_000);

  test.each([0, 1, 2, 3])("the helpers' four hands hold the walker in the baked track on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play(index);
    const { composition, performance, baked } = played;
    const track = prepareContactTrack(baked);
    let windows: number = 0;
    for (const helper of ["gia", "hux"]) {
      const walk = readPerformance.actions(performance, helper, false).find(
        ({ program }) => program === "supportingWalk",
      );
      assert.ok(walk, `${helper} walks the injured walker`);
      const body = readPerformance.bodyOf(composition, helper);
      const skeleton = readPerformance.skeleton(body, helper);
      const bones: (t: number) => IAutoMovieResolvedBones = readPerformance.bones(performance, helper);
      const contacts = performance.contacts.filter(
        (contact) => contact.performer === helper && contact.action === walk.action,
      );
      for (const contact of contacts) {
        if (contact.support.kind !== "person" || contact.support.subject !== "ivo") continue;
        if (contact.part !== "leftHand" && contact.part !== "rightHand") continue;
        ++windows;
        const from: number = contact.start;
        const to: number = contact.end;
        const bone: number = AutoMovieGeometryBoneIndex[contact.part];
        const decoded: (t: number) => IAutoMovieResolvedBones =
          track.bones(helper, skeleton.bones, new Set([contact.part]));
        for (let i: number = 0; from + i / RATE <= to; ++i) {
          const time: number = from + i / RATE;
          const error: number = AutoMovieGeometryVector3.distance(
            decoded(time)[bone]!.worldPosition, bones(time)[bone]!.worldPosition,
          );
          // The page draws the decoded hand: it must stay where the
          // performance holds it on the walker, within a contact site.
          assert.ok(
            error <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            `${helper}.${contact.part} is drawn ${(error * 1000).toFixed(3)} mm from its hold at ${time} s`,
          );
        }
      }
    }
    assert.equal(windows, 4, "two helpers hold the walker with both hands");
  }, 600_000);

  test("the verdicts read a walker sunk into the floor", () => {
    const played: checkSceneTakes.IPlayed = play(0);
    const { performance, baked } = played;
    const baseCast = checkHumanMotion.displayedCast(baked);
    // The same take with the injured walker drawn 2 cm lower via IDisplayedCast.
    const sunkCast: IAutoMovieCompilerMotion.IDisplayedCast = {
      read(seconds: number) {
        return baseCast.read(seconds).map((entry) =>
          entry.subject !== "ivo"
            ? entry
            : {
              ...entry,
              bones: entry.bones.map((bone) => ({
                ...bone,
                position: { ...bone.position, y: bone.position.y - 0.02 },
              })),
            },
        );
      },
    };
    const audited = readPerformance.humanVerdicts(performance, RATE, undefined, sunkCast);
    assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
    assert.ok(
      audited.value.findings.some(({ subject, check }) => subject === "ivo" && check === "floor"),
      describeHumanVerdicts(audited.value),
    );
  }, 600_000);
});
