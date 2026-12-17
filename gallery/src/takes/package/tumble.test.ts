import assert from "node:assert/strict";
import { test } from "vitest";

import { SceneTake } from "../../scenes/SceneTake";
import { SceneTrack } from "../../scenes/SceneTrack";
import { SCENES_SPORT } from "../../scenes/data/SCENES_SPORT";
import { FILM_FPS } from "../FILM_FPS";
import { TakeCompute } from "./TakeCompute";

test("the planted start of a cartwheel after a handstand survives curve preparation and playback", () => {
  const scene = SCENES_SPORT.find(({ id }) => id === "gymnastics-floor")!;
  assert.ok(scene.composition);
  const take = TakeCompute.take(SceneTake.apply(scene.composition, scene.takes[0]!), FILM_FPS);
  assert.ok("track" in take, "track" in take ? undefined : take.message);
  const index = take.timeline.tracks.findIndex(({ subject }) => subject === "uma");
  const tumble = take.timeline.tracks[index]!.spans.find(({ name }) => name === "tumble");
  assert.ok(tumble);
  const track = SceneTrack.prepare(take.track);
  function inverted(time: number): boolean {
    const bones = track.sample(time)[index]!;
    const height = (name: string) => bones.find(({ bone }) => bone === name)!.position.y;
    return Math.min(height("leftFoot"), height("rightFoot")) > height("hips");
  }
  assert.ok(!inverted(tumble.from));
  assert.ok(!inverted(tumble.to));
  let aloft = false;
  for (let t = tumble.from; t < tumble.to; t += 1 / FILM_FPS)
    aloft ||= inverted(t);
  assert.ok(aloft, "the cartwheel carries both feet above the hips");
});
