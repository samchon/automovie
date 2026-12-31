import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeGardenTool } from "./AutoMovieArchetypeGardenTool";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("garden tool declares each kind with its reference mass and contacts", () => {
  const trowel = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "handTrowel" }));
  assert.deepEqual(trowel.errors, []);
  assert.ok(trowel.weight !== null);
  assertNear(trowel.weight.mass, 0.18, "trowel mass");
  assert.deepEqual([...(trowel.sites ?? [])].map(({ id }) => id).sort(), ["grip", "scoopBlade"]);

  const pot = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "nurseryPot", potHeight: 0.1, potWall: 0.002 }));
  assert.deepEqual(pot.errors, []);
  const potInside = pot.sites!.find(({ id }) => id === "potInside")!;
  assertNear(potInside.frame.translation.y, 0.002, "pot interior floor");

  const seedling = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "seedling", potHeight: 0.1, potWall: 0.002 }));
  assert.deepEqual(seedling.errors, []);
  const soil = seedling.sites!.find(({ id }) => id === "rootball")!;
  const potGrip = seedling.sites!.find(({ id }) => id === "pot")!;
  assertNear(soil.frame.translation.y, 0.085, "soil top below rim");
  assertNear(potGrip.frame.translation.y, 0.0435, "pot hold midpoint");

  const plug = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "seedlingPlug" }));
  assert.deepEqual(plug.errors, []);
  assert.ok(["rootGrip", "rootball", "stem"].every((id) => (plug.sites ?? []).some((site) => site.id === id)));
  const stem = plug.sites!.find(({ id }) => id === "stem")!;
  assertNear(stem.frame.translation.y, 0.097, "stem grip height");
});

test("pruning shears pivot rotates upper grip and blade while lower grip stays fixed", () => {
  const rest = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "pruningShears", opening: 30 }), { pivot: 0 });
  const open = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "pruningShears", opening: 30 }), { pivot: 30 });
  assert.deepEqual(rest.errors, []);
  assert.deepEqual(open.errors, []);
  const lowerRest = rest.sites!.find(({ id }) => id === "lowerGrip")!.frame.translation;
  const lowerOpen = open.sites!.find(({ id }) => id === "lowerGrip")!.frame.translation;
  assertNear(lowerOpen.x, lowerRest.x, "lower grip x unchanged");
  assertNear(lowerOpen.z, lowerRest.z, "lower grip z unchanged");

  const turn = (30 * Math.PI) / 180;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const upperOpen = open.sites!.find(({ id }) => id === "upperGrip")!.frame.translation;
  assertNear(upperOpen.x, -0.0207 * c - 0.09 * s, "upper grip x rotated");
  assertNear(upperOpen.z, 0.0207 * s - 0.09 * c, "upper grip z rotated");
  const bladeOpen = open.sites!.find(({ id }) => id === "blade")!.frame.translation;
  assertNear(bladeOpen.x, 0.00432 * c + 0.06 * s, "blade tip x rotated");
  assertNear(bladeOpen.z, 0.06 * c - 0.00432 * s, "blade tip z rotated");
});

test("garden tool honors custom whorls, supplied trowel handle slot and faulty dimensions", () => {
  const bare = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "seedlingPlug", form: { whorls: [] } }));
  assert.deepEqual(bare.errors, []);
  assert.ok(bare.solids !== null && !Object.keys(bare.solids).some((name) => name.includes("leaf")));

  const three = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "seedlingPlug", form: { whorls: [{ up: 0.8, size: 1, count: 3, turn: 15 }] } }));
  assert.deepEqual(three.errors, []);
  assert.equal(Object.keys(three.solids ?? {}).filter((name) => name.includes("leaf")).length, 3);

  const customHandle = AutoMovieArchetypeBar.straight({
    matter: { material: "wood", color: "#805030", weight: { type: "density", kgPerM3: 700 } },
    length: 0.14,
    radius: 0.015,
  });
  const handleWithGrip = AutoMovieArchetypePart.leaf({
    element: customHandle.element,
    ports: customHandle.ports,
    sites: {
      grip: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing([0, 0.07, 0], [0, 1, 0], [0, 0, 1]),
        length: 0.1,
        radius: 0.015,
      }),
    },
  });
  const withSlot = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "handTrowel", handle: handleWithGrip }));
  assert.deepEqual(withSlot.errors, []);
  assert.ok((withSlot.sites ?? []).some(({ id }) => id === "grip"));

  const faulty = readPartProducts(compiler, AutoMovieArchetypeGardenTool.part({ kind: "handTrowel", bladeWidth: -0.05 }));
  assert.ok(faulty.errors.length > 0, "negative blade width reports a finding");
});
