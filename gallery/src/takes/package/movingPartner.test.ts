import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { SceneTake } from "../../scenes/SceneTake";
import { SCENES_STAGE_FIGHT } from "../../scenes/data/SCENES_STAGE_FIGHT";

test("settles the opening contact on the moving partner without burying a finger", () => {
  const scene = SCENES_STAGE_FIGHT.find(({ id }) => id === "chokehold")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[0]!);
  const built = PlaygroundPerformance.prepare({
    ...cast,
    performers: cast.performers.map((actor) => ({ ...actor, actions: actor.actions.slice(0, 1) })),
  });
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  const { performance, figures } = built.value;
  const people = figures.map(({ subject, body }) => ({ subject, body: PlaygroundBodies.get(body).body }));
  const poke = performance.segments("xia")[0]!;
  const response = performance.segments("yan")[0]!;
  assert.equal(poke.name, "poke");
  assert.equal(response.name, "leanBack");
  const tip = people[0]!.body.surfaces.regions.indexTipRight;
  const chest = people[1]!.body.surfaces.regions.chestLeft;
  const fingertip = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(tip);
  const target = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(chest);
  const hand = performance.bones("xia");
  const torso = performance.bones("yan");
  const at = (name: string): number =>
    poke.offset + poke.motion.events.find((event) => event.name === name)!.time;
  assert.equal(response.entryTime, at("ready"));
  for (const t of [at("relax"), at("ready"), at("strokeEnd"), at("ready")]) {
    const p = fingertip(hand(t)[AutoMovieCoreBoneIndex[tip.bone]]!);
    const q = target(torso(t)[AutoMovieCoreBoneIndex[chest.bone]]!);
    assert.ok(AutoMovieCoreVector3.distance(p, q) <= AutoMovieCoreFilmTolerance.SITE);
  }
  // An earlier quarter-interval check missed a 10.046 mm penetration
  // at 215/120 s. Measure the displayed bodies in both directions.
  const checked = AutoMovieMotionHumanVerdicts.partner({
    end: performance.end,
    bones: (subject) => performance.bones(subject),
    segments: (subject) => performance.segments(subject).map(
      ({ name, entryTime, offset, end, motion }) => ({ name, entryTime, offset, end, plan: motion }),
    ),
  }, people[0]!, people[1]!, 240);
  assert.ok(checked.success);
  assert.ok(checked.value.worst.value <= AutoMovieCoreFilmTolerance.SELF, JSON.stringify(checked.value.worst));
});
