import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";

const compiler = new AutoMovieCompiler();
const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeLongGun.test.ts",
  line: 1,
  column: 1,
};

test("takes the Kar 98k's printed length and barrel whole", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeLongGun.create(
        { location: LOCATION, ...FIREARM_SIEGE_INPUTS.longGun.rifle },
        3,
      ),
    ),
  );
  const muzzle = publication.model.affordances.find(
    (site) => site.id === "muzzle",
  )!.frame.translation;
  const sight = publication.model.affordances.find(
    (site) => site.id === "sight",
  )!.frame.translation;
  assert.ok(nclose(muzzle.z, 43.5 * 0.0254, 1e-9));
  assert.ok(nclose(muzzle.z - sight.z, 23.4 * 0.0254, 1e-9));
});

test("ends every receiver where the barrel starts, the barrel its drawn length to the muzzle", (): void => {
  for (const kind of AutoMovieArchetypeLongGun.KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLongGun.create(
          { location: LOCATION, ...FIREARM_SIEGE_INPUTS.longGun[kind] },
          4,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const receiver = archetypeExtent(reader, "z", ["receiver"]);
    const barrel = archetypeExtent(reader, "z", ["barrel"]);
    const muzzle = publication.model.affordances.find(
      (site) => site.id === "muzzle",
    )!.frame.translation;
    assert.ok(nclose(receiver.high, barrel.low, 1e-9), `${kind} receiver`);
    assert.ok(
      nclose(muzzle.z - barrel.low, publication.model.dimensions.barrel!, 1e-9),
      `${kind} barrel`,
    );
  }
});

test("builds a specimen by its author's own figures and reports one of them missing", (): void => {
  const specimen = {
    location: LOCATION,
    kind: "leverAction",
    sizes: "specimen",
    length: 0.95,
    barrel: 0.46,
    lengthOfPull: 0.33,
    sightHeight: 0.02,
    mass: 2.7,
    build: { barrelRadius: 0.009, stockHeight: 0.12, foreEndDiameter: 0.042 },
  } as const;
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeLongGun.create(specimen)),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const span = (axis: "x" | "y" | "z", part: string): number =>
    archetypeExtent(reader, axis, [part]).size;
  assert.ok(nclose(archetypeExtent(reader, "z").high, 0.95, 1e-9), "length");
  assert.ok(nclose(span("x", "barrel"), 0.018, 1e-9), "barrel");
  assert.ok(nclose(span("y", "stock"), 0.12, 1e-9), "butt");
  assert.ok(nclose(span("x", "fore-end"), 0.042, 1e-9), "fore-end");
  const { mass: _mass, ...weightless } = specimen;
  assert.equal(
    compiler.model.compile(AutoMovieArchetypeLongGun.create(weightless)).success,
    false,
  );
});

test("draws a musket's ramrod out of its front pipe", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeLongGun.create(
        { location: LOCATION, ...FIREARM_SIEGE_INPUTS.longGun.musket },
        5,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const slide = publication.model.affordances.find(
    (site) => site.id === "ramrod",
  )!;
  const drawn = requireArchetypeFixture(
    reader.read({ type: "pose", state: { ramrod: [slide.travel!] } }),
  );
  const tail: number =
    drawn.affordances.find((site) => site.id === "ramrod")!.frame.translation
      .z - publication.model.dimensions.barrel!;
  const pipe = publication.model.affordances.find(
    (site) => site.id === "pipe",
  )!;
  assert.ok(nclose(tail, pipe.frame.translation.z, 1e-9));
});

test("lets a bolt draw only with its handle all the way up", (): void => {
  const { joints, rig } = AutoMovieArchetypeLongGun.create(
    { location: LOCATION, ...FIREARM_SIEGE_INPUTS.longGun.rifle },
    3,
  );
  const lift = joints!.find(({ id }) => id === "bolt")!;
  const lugs = rig!.couplings!.find((tie) => tie.type === "latch" && tie.locked.of === "boltSlide")!;
  assert.ok("travel" in lift && lugs.type === "latch");
  assert.equal(lugs.by.of, "bolt");
  assert.deepEqual(lugs.free, { least: lift.travel, most: lift.travel });
});

test("carries a carbine's butt and a shotgun's fore-end on their slides", (): void => {
  for (const [kind, slide, carried] of [
    ["carbine", "stock", "butt"],
    ["shotgun", "pump", "foreEnd"],
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLongGun.create(
          { location: LOCATION, ...FIREARM_SIEGE_INPUTS.longGun[kind] },
          2,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
    );
    const rest = (id: AutoMovieArchetypeLongGun.Affordance) =>
      publication.model.affordances.find((site) => site.id === id)!;
    const travel: number = rest(slide).travel!;
    const moved = requireArchetypeFixture(
      reader.read({ type: "pose", state: { [slide]: [travel] } }),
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
