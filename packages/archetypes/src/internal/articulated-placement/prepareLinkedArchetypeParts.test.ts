import { AutoMovieCoreEntity, AutoMovieCoreQuaternion } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeQuadrupedEntity } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEntity";
import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("a projected rein keeps its held axis and rejects the same invalid span before drawing", () => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({}, 1));
  const rig = AutoMovieCoreEntity.prepare(AutoMovieArchetypeQuadrupedEntity.of(horse));
  const root = { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() };
  const rest = rig.pose({ root, links: {}, travels: {} }).links;
  const project = horse.prepareLinkedPose(rig.entity, rest);
  assert.ok(project);
  const draw = AutoMovieCoreEntity.prepareDrawFromLinks(horse, rig.entity, rest);
  const links = rig.pose({
    root: { ...root, position: { x: 0.2, y: 0, z: 0.5 } },
    links: {}, travels: {},
  }).links;
  const frames = horse.affordances.map(({ id, frame }) => ({
    ...frame,
    translation: {
      x: frame.translation.x + 0.2,
      y: frame.translation.y + (id === "leftRein" ? 0.1 : 0),
      z: frame.translation.z + 0.5,
    },
  }));
  const expected = horse.reposed(draw(links).parts, frames);
  const pose = project(links, frames);
  const rein = pose.frame("leftRein");
  assert.notDeepEqual(rein.rotation, horse.affordance("leftRein").frame.rotation);
  assert.deepEqual(rein, expected.affordance("leftRein").frame);
  rein.translation.x = 100;
  assert.deepEqual(pose.frame("leftRein"), expected.affordance("leftRein").frame);
  assert.deepEqual(pose.model().parts, expected.parts);
  assert.deepEqual(pose.model().affordances, expected.affordances);
  assert.equal(pose.model(), pose.model());

  const bad = frames.map((frame, i) => horse.affordances[i]!.id === "leftRein"
    ? { ...frame, scale: { ...frame.scale, x: 2 } }
    : frame);
  assert.throws(() => horse.reposed(draw(links).parts, bad), (error: unknown) => {
    assert.throws(() => project(links, bad), (early: unknown) => {
      assert.deepEqual(early, error);
      return true;
    });
    return true;
  });
});
