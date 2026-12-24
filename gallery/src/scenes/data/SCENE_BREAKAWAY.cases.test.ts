import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BakedTake } from "../../baked/BakedTake";
import { checkEntityMotion } from "../../checks/checkEntityMotion";
import { checkTakeChannels } from "../../checks/checkTakeChannels";
import { compareBakedTake } from "../../checks/compareBakedTake";
import { PlaygroundAddress } from "../../playground/PlaygroundAddress";
import { TakeCompute } from "../../takes/package/TakeCompute";
import { SceneTake } from "../SceneTake";
import { SceneTrack } from "../SceneTrack";
import { SceneArchetype } from "../package/SceneArchetype";
import { SCENE_BREAKAWAY } from "./SCENE_BREAKAWAY";

/** The seeded take replaces the intact drop on contact and retains every visible shard. */
test("the intact carton lands, separates and rests on the padded surface", (): void => {
  const composition = SCENE_BREAKAWAY.composition!;
  const motion = composition.entityMotion!;
  const mat = SceneArchetype.model(composition.objects![1]!);
  const surface = mat.affordance("surface").frame.translation.y;
  const width = mat.dimensions.width!;
  const length = mat.dimensions.length!;
  assert.deepEqual(PlaygroundAddress.decode(PlaygroundAddress.encode(composition)), { success: true, value: composition });
  const take = TakeCompute.take(composition, 24);
  assert("track" in take);
  const bytes = BakedTake.encode(take);
  const repeated = TakeCompute.take(composition, 24);
  assert("track" in repeated);
  assert.deepEqual(BakedTake.encode(repeated), bytes);
  const baked = BakedTake.decode(bytes);
  assert.equal(compareBakedTake(take, baked), null);
  assert.deepEqual(checkTakeChannels(composition, baked), []);
  assert.deepEqual(baked.fractures?.map(({ subject }) => subject), motion.laws.map(({ subject }) => subject));
  assert.deepEqual([...checkEntityMotion.stored(baked)], motion.laws.map(({ subject }) => `prop:${subject}`));
  const alternate = TakeCompute.take(SceneTake.apply(composition, SCENE_BREAKAWAY.takes[1]!), 24);
  assert("track" in alternate);
  assert.deepEqual(alternate.fractures, take.fractures);
  assert.notDeepEqual(alternate.track.values, take.track.values);

  const [fracture] = baked.fractures!;
  assert(fracture && "impact" in fracture);
  const [law] = motion.laws;
  assert(law?.name === "AutoMovieMotionProp.fracture");
  assert.equal(fracture.parts.length, law.params.geometry.sites.length);
  const track = baked.timeline.tracks.find(({ subject }) => subject === fracture.subject);
  const events = track?.spans[0]?.events ?? [];
  assert.equal(events.find(({ name }) => name === "fracture")?.seconds, fracture.impact);
  const release = events.find(({ name }) => name === "release")?.seconds;
  assert(release !== undefined && fracture.impact > release);
  const group = baked.props.indexOf(fracture.subject);
  const start = SceneTrack.sample(baked.track, 0)[group]!;
  const stop = SceneTrack.sample(baked.track, baked.duration)[group]!;
  assert(Math.abs(start[0]!.position.y - composition.objects![0]!.y!) <= Tolerance.FILM_SITE);
  assert(Math.abs(stop[0]!.position.y - surface) <= Tolerance.FILM_SITE);
  for (const [index, { id, geometry }] of fracture.parts.entries()) {
    assert(
      geometry?.type === "mesh" && geometry.mesh.indices !== null && geometry.mesh.indices.length > 0,
      `${id} has a nonempty indexed fracture mesh`,
    );
    const posed = stop.find(({ bone }) => bone === SceneTrack.PROP_PART + id);
    assert(posed);
    const { position } = posed;
    assert(AutoMovieGeometryVector3.length(position) > Tolerance.FILM_SITE);
    const rest = events.find(({ name }) => name === `shardRest${index + 1}`)?.seconds;
    assert(rest !== undefined && rest > fracture.impact && rest < baked.duration - 0.1);
    const settled = SceneTrack.sample(baked.track, baked.duration - 0.1)[group]!;
    assert.deepEqual(settled.find(({ bone }) => bone === posed.bone), posed);
    const points = geometry.mesh.positions;
    for (let at = 0; at < points.length; at += 3) {
      assert(Math.abs(position.x + points[at]!) <= width / 2);
      assert(Math.abs(position.z + points[at + 2]!) <= length / 2);
    }
  }
});

/** A bad partition keeps its available intact frame and its original finding. */
test("unusable fracture sites leave the prop intact and name the fault", (): void => {
  const composition = SCENE_BREAKAWAY.composition!;
  const motion = composition.entityMotion!;
  const [law] = motion.laws;
  assert(law?.name === "AutoMovieMotionProp.fracture");
  const site = law.params.geometry.sites[0]!;
  const response = TakeCompute.answer({
    kind: "take",
    fps: 24,
    composition: {
      ...composition,
      entityMotion: {
        ...motion,
        laws: [{ ...law, params: {
          ...law.params,
          geometry: { ...law.params.geometry, sites: [site, site] },
        } }],
      },
    },
  });
  assert(response.kind === "refusal" && response.value !== null);
  assert(response.value.fractures === undefined);
  assert.equal(response.refusal.performer, law.subject);
  assert.equal(response.refusal.errors?.[0]?.location?.subject, law.subject);
  assert.deepEqual(
    SceneTrack.sample(response.value.track, 0),
    SceneTrack.sample(response.value.track, response.value.duration),
  );
});
