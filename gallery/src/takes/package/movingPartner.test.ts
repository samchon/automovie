import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { SceneTake } from "../../scenes/SceneTake";
import { SCENES_STAGE_FIGHT } from "../../scenes/data/SCENES_STAGE_FIGHT";

function opening(take: number, count: number) {
  const scene = SCENES_STAGE_FIGHT.find(({ id }) => id === "chokehold")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[take]!);
  const built = PlaygroundPerformance.prepare({
    ...cast,
    performers: cast.performers.map((actor) => ({ ...actor, actions: actor.actions.slice(0, count) })),
  });
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  const { performance, figures } = built.value;
  const people = figures.map(({ subject, body }) => ({ subject, body: PlaygroundBodies.get(body).body }));
  return { performance, people };
}

test("settles the opening contact on the moving partner without burying a finger", () => {
  const { performance, people } = opening(0, 1);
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
    const p = fingertip(hand(t)[AutoMovieGeometryBoneIndex[tip.bone]]!);
    const q = target(torso(t)[AutoMovieGeometryBoneIndex[chest.bone]]!);
    assert.ok(AutoMovieGeometryVector3.distance(p, q) <= AutoMovieCoreFilmTolerance.SITE);
  }
  // An earlier quarter-interval check missed a 10.046 mm penetration
  // at 215/120 s. Measure the displayed bodies in both directions.
  checkPartner({ performance, people });
});

function checkPartner({ performance, people }: ReturnType<typeof opening>): void {
  const checked = AutoMovieMotionHumanVerdicts.partner({
    end: performance.end,
    bones: (subject) => performance.bones(subject),
    segments: (subject) => performance.segments(subject).map(
      ({ name, entryTime, offset, end, motion }) => ({ name, entryTime, offset, end, plan: motion }),
    ),
  }, people[0]!, people[1]!, 240);
  assert.ok(checked.success);
  assert.ok(checked.value.worst.value <= AutoMovieCoreFilmTolerance.SELF, JSON.stringify(checked.value.worst));
}

for (const take of [0, 2])
  test(`keeps the pulled torso clear without losing the timed lean in take ${take}`, () => {
    const pair = opening(take, 2);
    const { performance } = pair;
    const response = performance.segments("yan")[1]!;
    const contact = performance.segments("xia")[1]!;
    assert.equal(response.name, "grabbed");
    assert.equal(response.entryTime, contact.offset + contact.motion.events.find((e) => e.name === "ready")!.time);
    const stroke = response.offset + response.motion.events.find((e) => e.name === "stroke")!.time;
    const read = performance.bones("yan");
    function axis(t: number) {
      const bones = read(t);
      return AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(
        bones[AutoMovieGeometryBoneIndex.chest]!.worldPosition,
        bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition,
      ));
    }
    const peak = axis(stroke);
    const start = axis(response.offset);
    const posture = performance.posture("yan");
    const high = posture(stroke);
    const low = posture(response.offset);
    const expected = (key: string) => response.motion.variations.find((use) => use.key === key)!.value;
    const tilt = Math.hypot(high.pitch - low.pitch, high.roll - low.roll);
    assert.ok(Math.abs(tilt - expected("give.lean")) <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE);
    assert.ok(peak.z < start.z);
    const hips = (t: number) => read(t)[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
    const delta = AutoMovieGeometryVector3.subtract(hips(stroke), hips(response.offset));
    const distance = Math.hypot(delta.x, delta.z);
    const requested = expected("give.shift") * response.context.body.measure.stature;
    assert.ok(delta.z < 0 && distance > AutoMovieCoreFilmTolerance.REFINEMENT);
    if (take === 2) assert.ok(Math.abs(distance - requested) <= AutoMovieCoreFilmTolerance.REFINEMENT);
    else assert.ok(distance < requested);
    assert.deepEqual(axis(stroke), peak);
    checkPartner(pair);
  });
