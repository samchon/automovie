import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";
import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeBin } from "../../architecture/AutoMovieArchetypeBin";
import { subjects } from "../subjects";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import type { IArchetypeCaptureMember } from "./capture-subjects/IArchetypeCaptureMember";

for (const [name, create] of Object.entries(archetypeCaptureCatalog()))
  test(`${name} members publish an acoustic class at their first displayed second`, (): void => {
    const subject = create();
    assert(subject.members.length > 0, name);
    for (const member of subject.members) {
      const sample = member.at(0);
      assert.notEqual(sample.archetype.acoustic, undefined, `${name}/${member.name}`);
    }
  });

test("stock seats sound as their struck surfaces and homogeneous bins as their materials", (): void => {
  assert.equal(AutoMovieArchetypeSeat.create({ kind: "dining" }).acoustic, "wood");
  assert.equal(AutoMovieArchetypeSeat.create({ kind: "sofa" }).acoustic, "soft");
  assert.equal(AutoMovieArchetypeBin.create({ kind: "wheelieBin" }).acoustic, "plastic");
  assert.equal(AutoMovieArchetypeBin.create({ kind: "dumpster" }).acoustic, "metal");
});

test("frames the full ship deck on its own rather than at the vehicles' scale", (): void => {
  const catalog: ReturnType<typeof archetypeCaptureCatalog> =
    archetypeCaptureCatalog();
  assert.deepEqual(
    catalog.deck!().members.map(
      (member: IArchetypeCaptureMember): string => member.name,
    ),
    ["deck"],
  );
  assert.ok(
    catalog.vehicles!().members.every(
      (member: IArchetypeCaptureMember): boolean => member.name !== "deck",
    ),
  );
});

/**
 * @evidence contracts/development/testing.md#independent-expectations The room's 2.4 m ceiling and the stock lamp's 59-inch cord and 11-inch shade leave 0.622 m between the floor and the shade's lower edge. Read the displayed objects at the capture entry point.
 */
test("hangs the tableware pendant above the actual capture floor", async (): Promise<void> => {
  const draw: IAutoMovieRenderDrawScene = await subjects().tableware!.create();
  try {
    await draw.seek(0);
    const pendant: THREE.Object3D | undefined =
      draw.scene.getObjectByName("light-pendant");
    const ground: THREE.Object3D | undefined =
      draw.scene.getObjectByName("ground");
    assert.ok(pendant !== undefined && ground !== undefined);
    assert.equal(pendant.getWorldPosition(new THREE.Vector3()).y, 2.4);
    const bounds: THREE.Box3 = new THREE.Box3().setFromObject(pendant);
    const floor: number = new THREE.Box3().setFromObject(ground).max.y;
    assert.equal(floor, 0);
    assert.ok(Math.abs(bounds.min.y - floor - 0.622) < 1e-6);
  } finally {
    draw.dispose?.();
  }
});
