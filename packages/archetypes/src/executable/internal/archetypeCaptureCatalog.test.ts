import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";
import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeBin } from "../../architecture/AutoMovieArchetypeBin";
import { subjects } from "../subjects";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import type { IArchetypeCaptureMember } from "./capture-subjects/IArchetypeCaptureMember";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

const catalog: ReturnType<typeof archetypeCaptureCatalog> = archetypeCaptureCatalog();
const scenes: ReturnType<typeof subjects> = subjects();

for (const [name, create] of Object.entries(catalog))
  test(`${name} members publish an acoustic class at their first displayed second`, (): void => {
    const subject = create();
    assert(subject.members.length > 0, name);
    for (const member of subject.members) {
      const sample = member.at(0);
      assert.notEqual(sample.archetype.acoustic, undefined, `${name}/${member.name}`);
    }
  });

test("stock seats sound as their struck surfaces and homogeneous bins as their materials", (): void => {
  assert.equal(requireArchetypeFixture(AutoMovieArchetypeSeat.create({ kind: "dining" })).acoustic, "wood");
  assert.equal(requireArchetypeFixture(AutoMovieArchetypeSeat.create({ kind: "sofa" })).acoustic, "soft");
  assert.equal(requireArchetypeFixture(AutoMovieArchetypeBin.create({ kind: "wheelieBin" })).acoustic, "plastic");
  assert.equal(requireArchetypeFixture(AutoMovieArchetypeBin.create({ kind: "dumpster" })).acoustic, "metal");
});

test.each([
  ["aircraft", "aircraft-turned"],
  ["bird", "bird-raised"],
  ["fish", "fish-curled"],
  ["flower", "flower-bent"],
  ["grass", "grass-bent"],
  ["helicopter", "helicopter-turned"],
  ["insect", "insect-folded"],
  ["shrub", "shrub-bent"],
  ["snake", "snake-bent"],
] as const)("inspects the displayed stock %s pair on the capture clock", async (name, variant): Promise<void> => {
  const draw: IAutoMovieRenderDrawScene = await scenes[name]!.create();
  try {
    await draw.seek(0);
    const tick: IAutoMovieInspectionDiagnostics.ITime = { filmTime: 0, outputFrame: 0 };
    const packet: IAutoMovieInspectionDiagnostics | undefined = draw.inspectPlaced?.({
      time: tick,
      scene: draw.scene,
      camera: draw.camera,
      width: draw.width,
      height: draw.height,
      mode: "capture",
    });
    assert.ok(packet !== undefined);
    assert.deepEqual(packet.time, tick);
    assert.ok(packet.coverage.some(
      (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
        row.check === "collision" && row.success && row.required,
    ));
    const groups: string[] = packet.coverage.flatMap(
      (row: IAutoMovieInspectionDiagnostics.ICoverage): string[] =>
        row.success || row.type !== "excluded" || row.reason !== "rigid-assembly"
          ? []
          : [row.key],
    );
    assert.ok(groups.some((key: string): boolean => key.endsWith(`"${name}"]`)));
    assert.ok(
      groups.some((key: string): boolean => key.includes(`"${variant}#`)),
      "articulated parts must undergo collision checks against their rest groups",
    );
  } finally {
    draw.dispose?.();
  }
});

test("frames the full ship deck on its own rather than at the vehicles' scale", (): void => {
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

// A 59-inch cord and an 11-inch shade hang from a 2.4 m ceiling.
test("hangs the tableware pendant above the actual capture floor", async (): Promise<void> => {
  const draw: IAutoMovieRenderDrawScene = await scenes.tableware!.create();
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
