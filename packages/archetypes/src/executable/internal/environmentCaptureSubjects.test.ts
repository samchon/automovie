import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { environmentCaptureSubjects } from "./environmentCaptureSubjects";

const SUBJECTS: Readonly<Record<string, IAutoMovieRenderDrawSubject>> =
  environmentCaptureSubjects();

for (const [name, rooms] of [
  ["environment-house", ["house", "living", "kitchen", "bedroom", "study"]],
  ["environment-passages", ["bridge", "ramp", "stairs"]],
  ["environment-land", ["ground", "ground/water/pond"]],
  ["environment-lift", ["lift/walls", "lift/cab", "lift/stops/roof/doors"]],
  ["environment-ride", ["ride/track", "ride/carrier", "ride/stops/entry"]],
] as const)
  test(`${name} compiles and draws every one of its parts`, async () => {
    const drawn: IAutoMovieRenderDrawScene = await SUBJECTS[name]!.create();
    const nodes: string[] = drawn.scene
      .getObjectByName("set")!
      .children.map((child) => child.name);
    for (const room of rooms)
      assert.ok(
        nodes.some((node) => node.includes(`/${room}`)),
        `${room} in ${nodes.join(", ")}`,
      );
    drawn.dispose();
  });

test("the house's furniture stands clear of its doors and its arch", async () => {
  const drawn: IAutoMovieRenderDrawScene =
    await SUBJECTS["environment-house"]!.create();
  const set: THREE.Object3D = drawn.scene.getObjectByName("set")!;
  const bounds = (object: THREE.Object3D): THREE.Box3 =>
    new THREE.Box3().setFromObject(object, true);
  const nodes: string = set.children.map(({ name }) => name).join(", ");
  const leaves: THREE.Object3D[] = set.children.filter(({ name }) =>
    /house\/.*(door|service|entrance)/.test(name),
  );
  const furniture: THREE.Object3D[] = set.children.filter(({ name }) =>
    /^[^/]+\/(living|kitchen|bedroom|study)\//.test(name),
  );
  assert.ok(leaves.length >= 4 && furniture.length >= 10, nodes);
  // The arch of 1.4 by 2.2 m, 0.5 m deep on both sides of its wall.
  const arch: THREE.Box3 = new THREE.Box3(
    new THREE.Vector3(3.5, 0.01, 3.4),
    new THREE.Vector3(4.5, 2.2, 4.8),
  );
  for (const piece of furniture) {
    const box: THREE.Box3 = bounds(piece);
    for (const leaf of leaves)
      assert.ok(
        !box.intersectsBox(bounds(leaf)),
        `${piece.name} in ${leaf.name}`,
      );
    assert.ok(!box.intersectsBox(arch), `${piece.name} in the arch`);
  }
  drawn.dispose();
});
