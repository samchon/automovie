import assert from "node:assert/strict";
import { test } from "vitest";
import * as motions from "@automovie/motions";
import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { BakedTake } from "../../baked/BakedTake";
import { PlaygroundAddress } from "../../playground/PlaygroundAddress";
import type { IPlaygroundWaterLaw } from "../../playground/structures/IPlaygroundWaterLaw";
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
      assert.deepEqual(
        baked.water?.map(({ subject }) => subject) ?? [],
        motion.water?.map(({ subject }) => subject) ?? [],
        "every declared water sheet is displayed",
      );
      assert.equal(
        baked.cloth?.subject,
        motion.cloth?.subject,
        "the declared cloth panel is displayed",
      );
      const rigidSubjects: string[] = [
        ...motion.laws.map(({ subject }) => subject),
        ...(motion.groups ?? []).flatMap(({ subjects }) => subjects),
      ];
      if (motion.cloth !== undefined) rigidSubjects.push(motion.cloth.capsule);
      assertRigidMotion(baked, rigidSubjects);
      for (const [index, law] of (motion.water ?? []).entries())
        assertWaterMotion(law, baked.water![index]!, baked.track.frames);
      if (motion.cloth !== undefined) {
        assert.ok(baked.cloth, "the cloth surface survives the baked take");
        assert.equal(baked.cloth.frames.length, baked.track.frames, "every frame samples the cloth panel");
        assert.notDeepEqual(
          baked.cloth.frames[0]!.mesh.positions,
          baked.cloth.frames.at(-1)!.mesh.positions,
          "the cloth holds its rest mesh throughout the exchange",
        );
      }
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

/** A wave or wake changes the surface. A fountain changes the spray. */
function assertWaterMotion(law: IPlaygroundWaterLaw, water: ITake.IWater, frames: number): void {
  const { surfaces, spray } = water;
  const first: readonly number[] | undefined = surfaces[0]?.mesh.positions;
  assert.ok(first?.length, `${law.subject} has a water mesh`);
  if (law.name === "AutoMovieMotionWave.spray") {
    assert.ok(spray, `${law.subject} has spray samples`);
    assert.equal(spray.length, frames, "every frame samples the spray clock");
    const initial: string = JSON.stringify(spray[0]?.particles ?? []);
    assert.ok(
      spray.slice(1).some((sample): boolean => JSON.stringify(sample?.particles ?? []) !== initial),
      `${law.subject} holds its initial spray throughout the take`,
    );
    return;
  }
  assert.equal(surfaces.length, frames, "every frame samples the water surface");
  assert.ok(
    surfaces.slice(1).some(({ mesh }): boolean =>
      mesh.positions.some((value, index): boolean => value !== first[index]),
    ),
    `${law.subject} holds its initial surface throughout the take`,
  );
}
