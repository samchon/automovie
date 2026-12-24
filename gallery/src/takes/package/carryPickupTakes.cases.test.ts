import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { checkPickupTakes } from "../../checks/checkPickupTakes";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkSledEffort } from "../../checks/checkSledEffort";
import { checkVehicleScenes } from "../../checks/checkVehicleScenes";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/**
 * Loads taken up from the floor or the ground by the performers' own hands on
 * every listed take, with the whole cast, every preceding action and every
 * obstacle the scene stages.
 */
describe("floor pickups of carried loads on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`sled-and-carry take ${take}: the carrier lifts and keeps both kettlebells`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "sled-and-carry", take);
      const entries = checkPickupTakes.clear(compiler, played.performance, "zed");
      lifted(played.performance, entries, [["bellL", "left"], ["bellR", "right"]]);
      read(checkSledEffort, "sled-and-carry", take, played);
    });

  for (const take of [0, 1, 2, 3])
    test(`farmers-carry take ${take}: the athlete lifts both kettlebells and carries them to the end`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play(compiler, "farmers-carry", take);
      const entries = checkPickupTakes.clear(compiler, performance, "ari");
      for (const custody of lifted(performance, entries, [["bellL", "left"], ["bellR", "right"]]))
        assert.equal(custody.released, performance.interval.end, `${custody.prop} is carried to the end`);
    });

  test("van-and-pickup take 2: both loaders lift the case and the toolbox and carry them to their set-downs", { timeout: PLAY }, () => {
    const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "van-and-pickup", 2);
    for (const [subject, prop] of [["ann", "case"], ["ben", "toolbox"]] as const) {
      const entries = checkPickupTakes.clear(compiler, played.performance, subject);
      const [custody] = lifted(played.performance, entries, [[prop, "right"]]);
      const placing = readPerformance.actions(played.performance, subject, false).find(({ program }) => program === "putDown");
      assert.ok(placing && custody!.released > placing.interval.start, `${subject} carries the ${prop} into the set-down`);
    }
    read(checkVehicleScenes, "van-and-pickup", 2, played);
  });
});

/**
 * Check each pickup's hold and that its load leaves its rest by more than a
 * site's distance by the pickup's `lifted` cue.
 */
function lifted(
  performance: IAutoMoviePerformanceReader,
  entries: readonly IAutoMoviePerformanceReader.IAction[],
  loads: readonly (readonly [prop: string, side: "left" | "right"])[],
): checkPickupTakes.ICustody[] {
  assert.equal(entries.length, loads.length, "one pickup a load");
  return loads.map(([prop, side], index) => {
    const entry: IAutoMoviePerformanceReader.IAction = entries[index]!;
    const custody: checkPickupTakes.ICustody = checkPickupTakes.keep(performance, entry, prop);
    assert.equal(custody.side, side, `${prop} is held by the ${side} hand`);
    const frame = readPerformance.prop(performance, prop);
    const rest: number = frame(entry.interval.start).position.y;
    const up: number = frame(checkPickupTakes.cue(entry, "lifted")).position.y;
    assert.ok(up > rest + AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${prop} rises ${up - rest} m off its rest`);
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
