import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeVacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("vacuum cleaner turns on a lateral axle and carries the grip with its wand", () => {
  const { mass, ...sizes } = AutoMovieArchetypeVacuumCleaner.REFERENCE;
  const cleaner = AutoMovieArchetypeVacuumCleaner.part({ ...sizes, kg: mass });
  readObjects({ cleaner }, ({ port, site, weigh }) => {
    assertNear(weigh("cleaner").mass, 5, "authored mass");
    const axle = port("cleaner", "joint:wheelSpin").out;
    assertTriple(axle, [1, 0, 0], "axle");
    assert.ok(Math.atan2(Math.hypot(axle[1], axle[2]), axle[0]) * 180 / Math.PI <= 1e-6);
    assertTriple(site("cleaner", "grip").out, [0, 1, 0], "parked grip");
    const angle = 70 * Math.PI / 180;
    assertTriple(site("cleaner", "grip", { neckHinge: 70 }).out,
      [0, Math.cos(angle), Math.sin(angle)], "leaning grip");
  });
});

test("vacuum cleaner stands on its head and wheels at its reference size and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeVacuumCleaner.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 5, "mass");
  assertNear(product.bounds.size.x, 0.366, "width");
  assertNear(product.bounds.size.y, 1.1125, "height");
  assertNear(product.bounds.size.z, 0.3425, "depth");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["floorHead", "grip", "powerTriggerPush"]);
});

test("vacuum cleaner carries its trigger along the wand and reports faulty sizes", () => {
  const part = AutoMovieArchetypeVacuumCleaner.part();
  const rest = readPartProducts(compiler, part);
  const pulled = readPartProducts(compiler, part, { powerTrigger: 0.008 });
  const at = (product: typeof rest): readonly [number, number, number] => {
    const site = product.sites!.find(({ id }) => id === "powerTriggerPush")!;
    const p = site.frame.translation;
    return [p.x, p.y, p.z];
  };
  assert.deepEqual(rest.errors, []);
  assert.deepEqual(pulled.errors, []);
  assertTriple(at(pulled), [at(rest)[0], at(rest)[1] + 0.008, at(rest)[2]], "published site moves with trigger");
  assert.equal(rest.controls?.powerTrigger, 0);
  assert.equal(pulled.controls?.powerTrigger, 0.008);
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypePart.model("cleaner", AutoMovieArchetypePart.use(part)),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["site"], sites: ["powerTriggerPush"],
  }));
  const trigger = (position: number) => requireArchetypeFixture(reader.read({
    type: "site", id: "powerTriggerPush", state: { "wand:trigger": [position] },
    placement: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  })).frame.translation;
  const a = trigger(0);
  const b = trigger(0.008);
  assertTriple([a.x, a.y, a.z], at(rest), "trigger at rest");
  assertNear(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 0.008, "trigger travel");
  assertTriple([b.x - a.x, b.y - a.y, b.z - a.z], [0, 0.008, 0], "trigger rises");
  assert.ok(rest.controls !== null);
  assert.deepEqual(Object.keys(rest.controls).sort(), ["neckHinge", "powerTrigger", "wheelSpin"]);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeVacuumCleaner.part({ headWidth: -0.3 }));
  assert.ok(faulty.errors.length > 0, "negative head width reports a finding");
});
