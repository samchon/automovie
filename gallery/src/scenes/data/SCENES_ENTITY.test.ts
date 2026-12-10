import assert from "node:assert/strict";
import { test } from "vitest";
import * as motions from "@automovie/motions";
import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { BakedTake } from "../../baked/BakedTake";
import { PlaygroundAddress } from "../../playground/PlaygroundAddress";
import { TakeCompute } from "../../takes/package/TakeCompute";
import { SCENES } from "../SCENES";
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
      const take = TakeCompute.take(composition, 12);
      if (!("track" in take)) {
        failures.push(`${scene.id}: ${JSON.stringify(take)}`);
        continue;
      }
      assert.equal(take.track.fps, 12);
      const baked = BakedTake.decode(BakedTake.encode(take));
      assert.deepEqual(baked.track.values, take.track.values);
      assert.deepEqual(
        baked.water?.map(({ subject }) => subject) ?? [],
        composition.entityMotion?.water?.map(({ subject }) => subject) ?? [],
        "every declared water sheet is displayed",
      );
      assert.equal(
        baked.cloth?.subject,
        composition.entityMotion?.cloth?.subject,
        "the declared cloth panel is displayed",
      );
      const { values, frames } = baked.track;
      const stride: number = values.length / frames;
      const partsMove: boolean = values.some((value, index): boolean =>
        index >= stride && value !== values[index % stride],
      );
      const waterMoves: boolean = baked.water?.some(({ surfaces, spray }): boolean => {
        const start: readonly number[] = surfaces[0]!.mesh.positions;
        const firstSpray: string = JSON.stringify(spray?.[0]?.particles ?? []);
        return surfaces.slice(1).some(({ mesh }): boolean =>
          mesh.positions.some((value, i): boolean => value !== start[i]),
        ) || (spray?.slice(1).some((sample): boolean =>
          JSON.stringify(sample?.particles ?? []) !== firstSpray,
        ) ?? false);
      }) ?? false;
      assert.ok(
        waterMoves || partsMove,
        "every displayed frame holds its initial pose",
      );
      if (composition.entityMotion?.cloth !== undefined) {
        assert.ok(baked.cloth, "the cloth surface survives the baked take");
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
