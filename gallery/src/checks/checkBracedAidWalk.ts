import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { strict as assert } from "node:assert";

import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";

/** Read planting and support on each displayed aid's normal scene take. */
export const checkBracedAidWalk: readonly checkSceneTakes.IReader[] = [
  "walking-with-cane", "walking-with-walker", "walking-with-crutch",
].map((scene) => ({ scene, takes: [0], read }));

function read({ composition, performance }: checkSceneTakes.IPlayed): void {
  const object = composition.objects?.find(({ subject }) => subject === "aid");
  assert(object);
  const model = SceneArchetype.model(object);
  const pose = readPerformance.prop(performance, "aid");
  const aidAt = sceneAffordanceFrame.prepare(performance, model, "aid");
  const action = readPerformance.actions(performance, "walker", false).find(({ program }) => program === "aidWalk");
  assert(action);
  const contacts = performance.contacts.filter(
    (contact) => contact.performer === "walker" && contact.action === action.action,
  );
  for (const station of [1, 2, 3]) {
    const planted = readPerformance.instant(performance, "aided-walk", `aidPlant${station}`);
    const loaded = readPerformance.instant(performance, "aided-walk", `aidLoad${station}`);
    const unloaded = readPerformance.instant(performance, "aided-walk", `aidUnload${station}`);
    assert(planted < loaded && loaded < unloaded, `station ${station} plants before bearing`);
    const tip = aidAt(planted)("tip").pose.translation;
    assert(Math.abs(tip.y) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `station ${station} plants on the floor`);
    const stationary = pose(planted).position;
    const middle = (loaded + unloaded) / 2;
    for (const time of [loaded, middle, unloaded])
      assert(AutoMovieGeometryVector3.distance(pose(time).position, stationary) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
    assert(contacts.some(({ start, end, support }) =>
      start <= middle && middle < end && support.kind === "prop" && support.subject === "aid",
    ), `station ${station} keeps the grip on its braced aid`);
  }
}
