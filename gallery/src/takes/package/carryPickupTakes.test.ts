import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkPickupTakes } from "../../checks/checkPickupTakes";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkSledEffort } from "../../checks/checkSledEffort";
import { checkVehicleScenes } from "../../checks/checkVehicleScenes";

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/**
 * Loads taken up from the floor or the ground by the performers' own hands on
 * every listed take, with the whole cast, every preceding action and every
 * obstacle the scene stages. A floor load asks the hips to hinge before the
 * wrist reaches its handle; the hinge's result is read as the load leaving its
 * rest in the hand that took it.
 *
 * Scenarios:
 *
 * 1. Sled and carry, every take: the carrier takes both kettlebells up clear of
 *    her body, lifts each off the floor and keeps it in its hand until she sets
 *    it down; the sled check reads the published body combinations.
 * 2. Farmer's carry, every take: the athlete takes both kettlebells up clear of
 *    her body, lifts each off the floor and keeps both in hand to the end of
 *    the carry.
 * 3. Van and pickup with the bodies exchanged: both loaders take the case and
 *    the toolbox up clear of their bodies, lift them and keep them in hand to
 *    their set-downs, and the loading check reads the take.
 */
describe("floor pickups of carried loads on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`sled-and-carry take ${take}: the carrier lifts and keeps both kettlebells`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play("sled-and-carry", take);
      const entries = checkPickupTakes.clear(played.performance, "zed");
      lifted(played.performance, entries, [["bellL", "left"], ["bellR", "right"]]);
      read(checkSledEffort, "sled-and-carry", take, played);
    });

  for (const take of [0, 1, 2, 3])
    test(`farmers-carry take ${take}: the athlete lifts both kettlebells and carries them to the end`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play("farmers-carry", take);
      const entries = checkPickupTakes.clear(performance, "ari");
      for (const custody of lifted(performance, entries, [["bellL", "left"], ["bellR", "right"]]))
        assert.equal(custody.released, performance.end, `${custody.prop} is carried to the end`);
    });

  test("van-and-pickup take 2: both loaders lift the case and the toolbox and carry them to their set-downs", { timeout: PLAY }, () => {
    const played: checkSceneTakes.IPlayed = checkPickupTakes.play("van-and-pickup", 2);
    for (const [subject, prop] of [["ann", "case"], ["ben", "toolbox"]] as const) {
      const entries = checkPickupTakes.clear(played.performance, subject);
      const [custody] = lifted(played.performance, entries, [[prop, "right"]]);
      const placing = played.performance.segments(subject).find(({ name }) => name === "putDown");
      assert.ok(placing && custody!.released > placing.offset, `${subject} carries the ${prop} into the set-down`);
    }
    read(checkVehicleScenes, "van-and-pickup", 2, played);
  });
});

/**
 * Check each pickup's hold and that its load leaves its rest by more than a
 * site's distance by the pickup's `lifted` cue.
 */
function lifted(
  performance: AutoMovieMotionHumanPerformance,
  entries: readonly IAutoMovieMotionHumanSegment[],
  loads: readonly (readonly [prop: string, side: "left" | "right"])[],
): checkPickupTakes.ICustody[] {
  assert.equal(entries.length, loads.length, "one pickup a load");
  return loads.map(([prop, side], index) => {
    const entry: IAutoMovieMotionHumanSegment = entries[index]!;
    const custody: checkPickupTakes.ICustody = checkPickupTakes.keep(performance, entry, prop);
    assert.equal(custody.side, side, `${prop} is held by the ${side} hand`);
    const frame = performance.prop(prop);
    const rest: number = frame(entry.offset).position.y;
    const up: number = frame(checkPickupTakes.cue(entry, "lifted")).position.y;
    assert.ok(up > rest + AutoMovieCoreFilmTolerance.SITE, `${prop} rises ${up - rest} m off its rest`);
    return custody;
  });
}

/** Apply a scene check's reader where it lists the take. */
function read(
  readers: readonly checkSceneTakes.IReader[] | { readonly READERS: readonly checkSceneTakes.IReader[] },
  scene: string,
  take: number,
  played: checkSceneTakes.IPlayed,
): void {
  const list: readonly checkSceneTakes.IReader[] = "READERS" in readers ? readers.READERS : readers;
  const found: checkSceneTakes.IReader | undefined = list.find((candidate) => candidate.scene === scene);
  assert.ok(found, `${scene} has a scene check`);
  if (found.takes.includes(take)) found.read(played);
}
