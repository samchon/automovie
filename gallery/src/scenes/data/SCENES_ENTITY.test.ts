import assert from "node:assert/strict";
import { test } from "vitest";
import * as motions from "@automovie/motions";
import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { BakedTake } from "../../baked/BakedTake";
import { checkEntityTakeSurfaces } from "../../checks/checkEntityTakeSurfaces";
import { PlaygroundAddress } from "../../playground/PlaygroundAddress";
import { TakeCompute } from "../../takes/package/TakeCompute";
import type { ITake } from "../../takes/structures/ITake";
import { SCENES } from "../SCENES";
import { SceneTrack } from "../SceneTrack";
import { SCENES_ENTITY } from "./SCENES_ENTITY";
import { UNSTAGED_ENTITY_LAWS } from "./UNSTAGED_ENTITY_LAWS";

/** The scene catalog covers each public law with a playable composition or a reason. */
test("each public entity and legged law has a composition or a reason", (): void => {
  const staged: Set<string> = new Set();
  for (const scene of SCENES) {
    const motion = scene.composition?.entityMotion;
    for (const law of [...(motion?.laws ?? []), ...(motion?.groups ?? []), ...(motion?.water ?? [])])
      staged.add(law.name);
    if (motion?.cloth !== undefined) staged.add(motion.cloth.name);
    for (const object of scene.composition?.objects ?? []) {
      if (object.trajectory !== undefined)
        staged.add(ArchetypeRegistry.trajectoryExpression(object.producer));
      if (object.sheath !== undefined) staged.add("AutoMovieMotionProp.sheathe");
      if (object.worn !== undefined && "hip" in object.worn && object.worn.hip !== undefined)
        staged.add("AutoMovieMotionProp.hang");
    }
  }
  const entityOwners = Object.entries(motions).filter(([name]) =>
    name.startsWith("AutoMovieMotion") &&
    !name.startsWith("AutoMovieMotionHuman") &&
    name !== "AutoMovieMotionEntityVerdicts",
  );
  const publicLaws: Set<string> = new Set(entityOwners.flatMap(
    ([owner, namespace]) => Object.entries(namespace).flatMap(([member, value]) =>
      typeof value === "function" ? [`${owner}.${member}`] : [],
    ),
  ));
  assert.ok(publicLaws.size > 0, "the SDK exported no entity law");
  const declared: Set<string> = new Set([...staged].filter((name) => name.startsWith("AutoMovieMotion")));
  for (const [name, reason] of Object.entries(UNSTAGED_ENTITY_LAWS)) {
    assert.ok(reason.trim().length > 0, name);
    assert.ok(!declared.has(name), `${name} both plays and has an omission`);
    declared.add(name);
  }
  assert.deepEqual([...declared].sort(), [...publicLaws].sort());
});

/** The compositions survive the share-link format without losing law data. */
test("entity studies stay intact across the playground address", (): void => {
  assert.ok(SCENES_ENTITY.length > 0);
  for (const scene of SCENES_ENTITY) {
    const composition = scene.composition!;
    assert.deepEqual(PlaygroundAddress.decode(PlaygroundAddress.encode(composition)), composition, scene.id);
  }
});

/** The take response carries a positioned SDK refusal through the worker. */
test("a refused stock pose names the placed animal and authored key", (): void => {
  const scene = SCENES_ENTITY.find(({ id }) => id === "entity-quadruped-pose");
  const composition = scene?.composition;
  const motion = composition?.entityMotion;
  const law = motion?.laws[0];
  assert.ok(composition && motion && law?.name === "AutoMovieMotionLegged.pose");
  const dog = composition.objects?.find(({ subject }) => subject === law.subject);
  const first = law.params.keys[0];
  assert.ok(dog && first);
  const subject = "named-dog";
  const response = structuredClone(TakeCompute.answer({
    kind: "take",
    id: 37,
    fps: 12,
    composition: {
      ...composition,
      objects: [{ ...dog, subject }],
      entityMotion: {
        ...motion,
        laws: [{ ...law, subject, params: { ...law.params, keys: [first, first] } }],
      },
    },
  }).response);
  assert.ok(response.kind === "refusal");
  assert.equal(response.id, 37);
  assert.equal(response.refusal.performer, subject);
  assert.equal(response.refusal.axis, "keys[1].time");
  assert.equal(response.refusal.value, 0);
  assert.equal(response.refusal.fix, "Order the posture keys by strictly increasing film seconds.");
  assert.deepEqual(response.refusal.errors?.map(({ domain, kind, location, path }) =>
    ({ domain, kind, location, path }),
  ), [{
    domain: "motion",
    kind: "parameter",
    location: { subject, act: "pose" },
    path: "keys[1].time",
  }]);
});

/** Each prepared composition can be sampled through the actual take entry point. */
test("the stock entity studies produce moving prop tracks", (): void => {
  const failures: string[] = [];
  for (const scene of SCENES_ENTITY) {
    const composition = scene.composition!;
    try {
      const motion = composition.entityMotion;
      assert.ok(motion, "the study declares its entity motion");
      const take = TakeCompute.take(composition, 12);
      if (!("track" in take)) {
        failures.push(`${scene.id}: ${JSON.stringify(take)}`);
        continue;
      }
      assert.equal(take.track.fps, 12);
      const baked = BakedTake.decode(BakedTake.encode(take));
      assert.deepEqual(baked.track.values, take.track.values);
      assert.deepEqual(baked.figures, [], "an entity take has no human figure group");
      assert.ok(baked.track.frames > 1, "the take consists of multiple frames");
      checkEntityTakeSurfaces(motion, take, baked);
      const rigidSubjects: string[] = [
        ...motion.laws.map(({ subject }) => subject),
        ...(motion.groups ?? []).flatMap(({ subjects }) => subjects),
      ];
      if (motion.cloth !== undefined) rigidSubjects.push(motion.cloth.capsule);
      assertRigidMotion(baked, rigidSubjects);
    } catch (error: unknown) {
      failures.push(`${scene.id}: ${String(error)}`);
    }
  }
  assert.deepEqual(failures, []);
}, 60_000);

/** Each named rigid subject changes its own packed pose. */
function assertRigidMotion(baked: ITake, subjects: readonly string[]): void {
  const { offsets, width } = SceneTrack.prepare(baked.track);
  const { values, frames } = baked.track;
  for (const subject of subjects) {
    const group: number = baked.props.indexOf(subject);
    assert.ok(group >= 0, `${subject} has no baked prop`);
    const from: number = offsets[group]!;
    const to: number = offsets[group + 1] ?? width;
    const initial: SceneTrack.Values = values.subarray(from, to);
    assert.ok(initial.length > 0, `${subject} has no baked pose values`);
    const moves: boolean = Array.from({ length: frames - 1 }, (_, index) => index + 1)
      .some((frame): boolean => initial.some((value, column): boolean =>
        values[frame * width + from + column] !== value,
      ));
    assert.ok(moves, `${subject} holds its initial pose throughout the take`);
  }
}
