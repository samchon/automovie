import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { LONG_GUN_MODELS } from "../../internal/firearm-geometry/LONG_GUN_MODELS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

function pieceParts(model: IAutoMovieModelPublication.IRest, piece: string): string[] {
  const matched = model.parts
    .filter(
      ({ id, name }) =>
        name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
    )
    .map(({ id }) => id);
  assert.ok(matched.length > 0, piece);
  return matched;
}

test("takes the Kar 98k's printed length and barrel whole", (): void => {
  const rifle = AutoMovieArchetypeLongGun.part({ kind: "rifle", model: "kar98k" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("kar98k", AutoMovieArchetypePart.use(rifle, { seed: 3 }))),
  );
  const muzzle = publication.model.affordances.find(
    (site) => site.id === "mouth",
  )!.frame.translation;
  const sight = publication.model.affordances.find(
    (site) => site.id === "sight",
  )!.frame.translation;
  assert.ok(nclose(muzzle.z, LONG_GUN_MODELS.rifle.kar98k.length, 1e-9));
  assert.ok(nclose(muzzle.z - sight.z, LONG_GUN_MODELS.rifle.kar98k.barrel, 1e-9));
  assertPartDualDetail({ rifle });
});

test("ends every receiver where the barrel starts, the barrel its drawn length to the muzzle", (): void => {
  const INCH: number = 0.0254;
  const barrels: Record<AutoMovieArchetypeLongGun.Kind, number> = {
    carbine: 14.5 * INCH,
    shotgun: 18.5 * INCH,
    musket: LONG_GUN_MODELS.musket.shortLand.barrel,
    rifle: LONG_GUN_MODELS.rifle.kar98k.barrel,
    leverAction: 20.25 * INCH,
  };
  for (const kind of AutoMovieArchetypeLongGun.KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePart.model(`long-${kind}`, AutoMovieArchetypePart.use(AutoMovieArchetypeLongGun.part({ kind }), { seed: 4 })),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const receiverParts = publication.model.parts
      .filter(({ id, name }) => {
        const key = name ?? id;
        return key === "receiver" || key.startsWith("receiver-") || id.startsWith("receiver");
      })
      .map(({ id }) => id);
    assert.ok(receiverParts.length > 0, `${kind} receiver parts`);
    const receiver = archetypeExtent(reader, "z", receiverParts);
    const barrel = archetypeExtent(reader, "z", pieceParts(publication.model, "barrel"));
    const muzzle = publication.model.affordances.find(
      (site) => site.id === "mouth",
    )!.frame.translation;
    assert.ok(nclose(receiver.high, barrel.low, 1e-9), `${kind} receiver`);
    assert.ok(
      nclose(muzzle.z - barrel.low, barrels[kind], 1e-9),
      `${kind} barrel`,
    );
  }
});

test("builds a specimen by its author's own figures", (): void => {
  const specimen = AutoMovieArchetypeLongGun.part({
    kind: "leverAction",
    length: 0.95,
    barrel: 0.46,
    lengthOfPull: 0.33,
    sightHeight: 0.02,
    kg: 2.7,
    build: { barrelRadius: 0.009, stockHeight: 0.12, foreEndDiameter: 0.042 },
  });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("lever-specimen", AutoMovieArchetypePart.use(specimen))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const span = (axis: "x" | "y" | "z", piece: string): number =>
    archetypeExtent(reader, axis, pieceParts(publication.model, piece)).size;
  assert.ok(nclose(archetypeExtent(reader, "z").high, 0.95, 1e-9), "length");
  assert.ok(nclose(span("x", "barrel"), 0.018, 1e-9), "barrel");
  const butt = publication.model.affordances.find(({ id }) => id === "butt")!;
  assert.ok(butt.surface?.type === "patch" && butt.surface.outline.length >= 4);
  const buttZ = butt.surface.outline.map(({ z }) => z);
  assert.ok(nclose(Math.max(...buttZ) - Math.min(...buttZ), 0.12, 1e-9), "butt");
  assert.ok(nclose(span("x", "fore-end"), 0.042, 1e-9), "fore-end");
  assert.ok(nclose(publication.model.properties!.mass, 2.7, 1e-9), "mass");
});

test("draws a musket's ramrod out of its front pipe", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model("musket", AutoMovieArchetypePart.use(AutoMovieArchetypeLongGun.part({ kind: "musket" }), { seed: 5 })),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const travel = reader.joints.find(({ id }) => id === "ramrod")!.axes[0]!.range![1]!;
  const drawn = requireArchetypeFixture(
    reader.read({ type: "pose", state: { ramrod: [travel] } }),
  );
  // Hand takes the 9 cm ahead of the front pipe, so ramrod site is 4.5 cm behind its front end.
  const tail: number =
    drawn.affordances.find((site) => site.id === "ramrod")!.frame.translation.z +
    0.045 -
    LONG_GUN_MODELS.musket.shortLand.barrel;
  const pipe = publication.model.affordances.find(
    (site) => site.id === "pipe",
  )!;
  assert.ok(nclose(tail, pipe.frame.translation.z, 1e-9));
});

test("lets a bolt draw only with its handle all the way up", (): void => {
  const rifle = AutoMovieArchetypeLongGun.part({ kind: "rifle" });
  const lugs = rifle.rig!.couplings!.find(
    (tie) => tie.type === "latch" && tie.locked.of === "boltSlide",
  )!;
  assert.ok(lugs.type === "latch");
  assert.equal(lugs.by.of, "bolt");
  assert.deepEqual(lugs.free, { least: 70, most: 70 });
  readObjects({ rifle }, ({ compiler: partsCompiler }) => {
    const reader = requireArchetypeFixture(
      partsCompiler.parts.prepare("rifle", { ports: [], controls: ["bolt", "boltSlide"] }),
    );
    try {
      assert.equal(reader.pose({ bolt: 0, boltSlide: 0.05 }, { bolt: 0, boltSlide: 0 }).success, false);
      assert.equal(reader.pose({ bolt: 70, boltSlide: 0.05 }, { bolt: 70, boltSlide: 0 }).success, true);
    } finally {
      reader.close();
    }
  });
});

test("carries a carbine's butt and a shotgun's fore-end on their slides", (): void => {
  for (const [kind, slide, carried, extra] of [
    ["carbine", "stock", "butt", { stockRelease: [1] }] as const,
    ["shotgun", "pump", "foreEnd", {}] as const,
  ]) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePart.model(`slide-${kind}`, AutoMovieArchetypePart.use(AutoMovieArchetypeLongGun.part({ kind }), { seed: 2 })),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
    );
    const rest = (id: AutoMovieArchetypeLongGun.Affordance) =>
      publication.model.affordances.find((site) => site.id === id)!;
    const travel: number = reader.joints.find(({ id }) => id === slide)!.axes[0]!.range![1]!;
    const moved = requireArchetypeFixture(
      reader.read({ type: "pose", state: { ...extra, [slide]: [travel] } }),
    );
    const movedCarried = moved.affordances.find((site) => site.id === carried)!;
    assert.ok(
      nclose(
        movedCarried.frame.translation.z,
        rest(carried).frame.translation.z - travel,
        1e-9,
      ),
      kind,
    );
  }
});
