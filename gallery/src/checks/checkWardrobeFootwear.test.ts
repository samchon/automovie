import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkPickupTakes } from "./checkPickupTakes";
import { checkSceneTakes } from "./checkSceneTakes";
import { checkWardrobeFootwear } from "./checkWardrobeFootwear";

function play(index: number): checkSceneTakes.IPlayed {
  const job: checkSceneTakes.ITakeJob = checkSceneTakes.list(["wardrobe-change"])[index]!;
  const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
  assert.ok(
    result.success,
    result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
  );
  assert.ok(result.value.performance);
  return { ...result.value, performance: result.value.performance };
}

/**
 * The footwear actions inside the wardrobe scene's whole chain: no scene or
 * profile case names the shoe alone, so the shoe is read where the scene
 * wears it, after the jacket, the zip and the seat.
 */
describe("checkWardrobeFootwear", () => {
  test.each([0, 1, 2, 3])("the worn shoe rides the foot and bears on the floor on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play(index);
    // The jacket, shoe and jacket pickups of the same played take, read by
    // the pickup owner's checks rather than played again.
    const pickups = checkPickupTakes.clear(played.performance, "actor");
    assert.equal(pickups.length, 3);
    for (const [entry, prop] of pickups.map((e, i) => [e, ["jacket", "shoe", "jacket"][i]!] as const))
      checkPickupTakes.keep(played.performance, entry, prop);
    checkWardrobeFootwear.READERS[0]!.read(played);
  }, 600_000);

  test("reads a shoe dropped off the foot through the floor", () => {
    const played: checkSceneTakes.IPlayed = play(2);
    const { performance } = played;
    const worn: checkWardrobeFootwear.IWorn = checkWardrobeFootwear.measure(played);
    // The same take with the shoe drawn 3 cm lower once it is on the foot.
    const dropped: AutoMovieMotionHumanPerformance = Object.create(performance, {
      prop: {
        value: (subject: string) => {
          const frame = performance.prop(subject);
          if (subject !== "shoe") return frame;
          return (time: number): IAutoMovieRigidTransform => {
            const read = frame(time);
            const drop: number = time > worn.from ? 0.03 : 0;
            return { ...read, position: { ...read.position, y: read.position.y - drop } };
          };
        },
      },
    });
    const moved = checkWardrobeFootwear.measure({ ...played, performance: dropped });
    assert.ok(moved.shift > AutoMovieCoreFilmTolerance.SITE);
    assert.ok(moved.lowest < worn.lowest - 0.02);
    assert.throws(() => checkWardrobeFootwear.READERS[0]!.read({ ...played, performance: dropped }), /shifts|sinks/);
  }, 600_000);
});
