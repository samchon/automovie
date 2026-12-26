import { CAT_SPECIES } from "../../internal/quadruped-anatomy/CAT_SPECIES";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadrupedBody as Body } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const COLLAR = {
  width: 0.02,
  thickness: 0.003,
  leadLength: 0.6,
  leadRadius: 0.004,
} as const;

const ids = (parts: readonly { id: string }[]): Set<string> =>
  new Set(parts.map(({ id }) => id));

const paths = (result: ReturnType<AutoMovieCompiler["model"]["compile"]>): string[] => {
  const faults = requireStatedFaults(result);
  return faults.map(({ segments }) => segments.slice(-2).join(".")).sort();
};

describe("a deer", (): void => {
  test("grows symmetric antlers and tines on an adult male unless disabled", (): void => {
    const buck = ids(
      requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeDeer.create({ cohort: "boso-adult-male" })),
      ).model.parts,
    );
    const tines = (side: string): number =>
      [...buck].filter((id) => id.startsWith(`${side}AntlerTine`)).length;
    assert.ok(buck.has("leftAntler") && buck.has("rightAntler"));
    assert.ok(tines("left") > 0);
    assert.equal(tines("left"), tines("right"));

    const shed = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeDeer.create({
        cohort: "boso-adult-male",
        antlers: false,
      })),
    );
    assert.ok(!shed.model.parts.some(({ id }) => id.includes("Antler")));
  });

  test("reports a lead without authored mass and nothing of a female's antlers", (): void => {
    assert.deepEqual(
      paths(
        compiler.model.compile(AutoMovieArchetypeDeer.create({
          cohort: "boso-adult-female",
          antlers: true,
          lead: {
            width: 0.04,
            thickness: 0.004,
            leadLength: 1.2,
            leadRadius: 0.005,
          },
        })),
      ),
      ["fixed.mass"],
    );
  });
});

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());

function dog(input: Omit<AutoMovieArchetypeDog.IParams, "location">, seed?: number) {
  return compiler.model.compile(AutoMovieArchetypeDog.create({
    ...input,
  }, seed));
}

describe("a dog", (): void => {
  test("keeps the trunk and hindquarters cells and adds the collar cells and lead contact", () => {
    const bare = requireArchetypeFixture(dog({ mass: 22, cohort: "pet" }, 43)).model;
    assert.deepEqual([...bare.cells.keys()].sort(), ["hindquarters", "trunk"]);
    assert.ok(!bare.affordances.some(({ id }) => id === "lead"));
    const led = requireArchetypeFixture(dog({ mass: 22, cohort: "pet", collar: COLLAR }, 43)).model;
    assert.ok(led.cells.has("trunk"));
    assert.ok(led.cells.has("hindquarters"));
    const added = [...led.cells.keys()].filter((id) => !bare.cells.has(id));
    assert.ok(added.length > 0);
    assert.ok(added.every((id) => !ids(bare.parts).has(id)), "only the collar adds cells");
    assert.equal(led.affordances[0]?.id, "lead");
    assert.ok(["leftEar", "rightEar"].every((id) => ids(bare.parts).has(id)));
  });

  test("reports nonpositive dimensions and mass together", () => {
    const errors = paths(dog({
      mass: 0, collar: { width: 0, thickness: 0, leadLength: 0, leadRadius: 0 },
    }, 1));
    assert.deepEqual(errors.map((path) => path.split(".").at(-1)), [
      "collarWidth", "leadLength", "leadRadius", "thickness", "mass",
    ]);
  });

  test("records no stride time and needs no seed once its cohort is named", () => {
    const { model } = requireArchetypeFixture(dog({ mass: 22, cohort: "pet" }));
    assert.ok(!("tempo" in model.dimensions));
  });

  test("becomes a dog of the author's own size, whose girth follows the height unless it is stated", () => {
    const { withersHeight, girth } = AutoMovieArchetypeDog.MODELS.pet;
    const puppy = requireArchetypeFixture(dog({
      mass: 5, cohort: "pet", build: { withers: withersHeight! / 2 },
    })).model;
    assert.ok(Math.abs(puppy.dimensions.withersHeight! - withersHeight! / 2) < 1e-12);
    assert.ok(Math.abs(puppy.dimensions.girth! - girth! / 2) < 1e-12);
    const stout = requireArchetypeFixture(dog({
      mass: 9, cohort: "pet", build: { withers: withersHeight! / 2, girth: girth! },
    })).model;
    assert.equal(stout.dimensions.girth, girth);
    const faulty = paths(dog({ mass: 5, cohort: "pet", build: { withers: 0, girth: -1 } }));
    for (const field of ["fixed.withersHeight", "fixed.girth"])
      assert.ok(faulty.includes(field), field);
  });

  test("wears the author's own ears in place of the stock ones", () => {
    const build = {
      body: { head: {
        poll: { length: 0.3, pitch: 45 }, nose: { length: 0.3, pitch: -20 }, radius: 0.08, mouth: 0,
        ears: { length: 0.2, width: 0.1, plateThickness: 0.01, direction: { x: 1, y: -0.2, z: 0 } },
      } },
    } as const;
    const { model } = requireArchetypeFixture(dog({ mass: 22, cohort: "pet", collar: COLLAR, build }));
    const own = ids(model.parts);
    for (const id of ["leftEar", "rightEar"]) assert.ok(own.has(id), id);
    const { withersHeight, headRadius, neckLength } = model.dimensions;
    assert.ok(Math.abs(headRadius! - 0.08 * withersHeight!) < 1e-12);
    assert.ok(Math.abs(neckLength! - 0.3 * withersHeight!) < 1e-12);
  });

  test("keeps an unrepresentable grip beside the other findings", () => {
    for (const mass of [22, 0]) {
      const errors = paths(dog({ mass, collar: { ...COLLAR, leadRadius: Number.MAX_VALUE } }, 1));
      assert.deepEqual(errors.map((path) => path.split(".").at(-1)),
        mass === 0 ? ["leadRadius", "mass"] : ["leadRadius"]);
    }
  });
});

describe("a fitted lead", () => {
  const led = (collar: Partial<AutoMovieArchetypeDog.ICollar>) =>
    dog({ mass: 22, cohort: "pet", collar: { ...COLLAR, handHeight: 0.95, ...collar } });

  test("is a rein grasp as wide as the lead, held at the requested height on the dog's left", () => {
    const grip = (leadLength: number) => {
      const model = requireArchetypeFixture(led({ leadLength })).model;
      const site = model.affordances.find(({ id }) => id === "lead");
      assert.ok(site);
      return site;
    };
    const short = grip(1.2);
    const long = grip(1.8);
    assert.ok(Math.abs(short.aperture! - 2 * COLLAR.leadRadius) < 1e-12);
    for (const grasp of [short, long])
      assert.ok(Math.abs(grasp.frame.translation.y - 0.95) < 1e-6);
    assert.ok(short.frame.translation.x > 0);
    assert.ok(long.frame.translation.x > short.frame.translation.x);
  });

  test("leaves on the side and reaches down to the hand its author states", () => {
    const { model } = requireArchetypeFixture(led({ leadLength: 1.2, side: "right", handHeight: 0.4 }));
    const site = model.affordances.find(({ id }) => id === "lead");
    assert.ok(site && site.frame.translation.x < 0);
    assert.ok(Math.abs(site.frame.translation.y - 0.4) < 1e-6);
  });

  test("reports a collar wider than the measured neck", () => {
    const result = led({ width: 10 });
    const faults = requireStatedFaults(result);
    assert.equal(faults.length, 1);
    assert.equal(faults[0]!.segments.at(-1), "collarWidth");
  });
});

describe("a dog's cohort", () => {
  const size = (cohort: "pet" | "show" | "sled" | undefined, seed?: number) => {
    const model = requireArchetypeFixture(dog({ mass: 22, cohort }, seed)).model;
    const d = model.dimensions;
    assert.ok(Math.abs(d.barrelWidthRadius! / d.barrelDepthRadius! - 9 / 11) < 1e-12);
    return [d.withersHeight, d.girth] as const;
  };
  const row = (cohort: "pet" | "show" | "sled") =>
    [AutoMovieArchetypeDog.MODELS[cohort].withersHeight, AutoMovieArchetypeDog.MODELS[cohort].girth] as const;

  test("keeps each named cohort's measurements and reports a missing choice without a seed", () => {
    for (const cohort of ["pet", "show", "sled"] as const) assert.deepEqual(size(cohort), row(cohort));
    requireDrawnFaults(dog({ mass: 22 }));
  });
  test("states a named cohort alone and stands each pair of legs by one measure", () => {
    const show = AutoMovieArchetypeDog.create({ mass: 22, cohort: "show" });
    assert.equal(ids(show.parts).size, show.parts.length);
    assert.deepEqual(show.unknowns!.map(({ id }) => id), ["foreHeight", "hindHeight"]);
    const { reader } = prepareArchetype(show, { tables: ["extent"], sites: [] });
    for (const limb of Body.LIMBS)
      assertNear(archetypeExtent(reader, "y", [Body.BONES[limb][3]]).low, 0, limb);
  });
  test("draws one whole measured pair under a seed", (): void => {
    const drawn = size(undefined, 1).join();
    assert.ok((["pet", "show", "sled"] as const).some((cohort) => row(cohort).join() === drawn), drawn);
  });
});

describe("the colors of an animal", (): void => {
  const OWN = "#010203";

  test("let an author color the coat, the horns, the ears and the antlers", (): void => {
    const ox = AutoMovieArchetypeOx.create({
      ...AutoMovieArchetypeOx.REFERENCE,
      colors: { coat: OWN, tail: OWN, horns: OWN, ears: OWN },
    });
    const deer = AutoMovieArchetypeDeer.create({
      cohort: "boso-adult-male",
      colors: { antlers: OWN },
    });
    const colorOf = (parts: readonly { id: string; color?: string }[], id: string) =>
      parts.find((part) => part.id === id)?.color;
    const stock: readonly (string | undefined)[] = Object.values(AutoMovieArchetypeOx.COLORS);
    assert.ok(ox.parts.every(({ color }) => !stock.includes(color)));
    assert.deepEqual(["leftHorn", "rightEar"].map((id) => colorOf(ox.parts, id)), [OWN, OWN]);
    assert.deepEqual(["leftAntler", "rightAntlerTine1"].map((id) => colorOf(deer.parts, id)), [OWN, OWN]);
  });
});

describe("a cat", (): void => {
  test("reports a nonpositive mass on its field", (): void => {
    assert.deepEqual(paths(compiler.model.compile(AutoMovieArchetypeCat.create({ mass: 0 }))), [
      "fixed.mass",
    ]);
  });

  test("keeps its measured weight through a new coat and asks for one with a new size", (): void => {
    const cat = (params: Omit<AutoMovieArchetypeCat.IParams, "location">) =>
      compiler.model.compile(AutoMovieArchetypeCat.create({
        ...params,
      }));
    const black = requireArchetypeFixture(
      cat({ colors: { coat: "#222222", tail: "#222222" } }),
    );
    assert.equal(black.model.dimensions.mass, CAT_SPECIES.cohorts.adult.bareMass);
    assert.deepEqual(paths(cat({ build: { withers: 0.2 } })), ["fixed.mass"]);
    assert.ok(cat({ mass: 2, build: { withers: 0.2 } }).success);
  });
});

describe("a camel", (): void => {
  test("draws the same cohort dimensions from the same seed and reports a nonpositive mass", (): void => {
    const first = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeCamel.create({ mass: 420 }, 17)),
    );
    const second = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeCamel.create({ mass: 420 }, 17)),
    );
    assert.equal(
      first.model.dimensions.withersHeight,
      second.model.dimensions.withersHeight,
    );
    const invalid = {
      mass: 0 };
    assert.deepEqual(paths(compiler.model.compile(AutoMovieArchetypeCamel.create(invalid, 17))), ["fixed.mass"]);
    assert.deepEqual(paths(compiler.model.compile(AutoMovieArchetypeCamel.create(invalid))),
      ["choices.cohort", "fixed.mass"]);
  });
});

describe("an ox", (): void => {
  test("lays symmetric horns and ears", (): void => {
    const parts = ids(
      requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeOx.create({ ...AutoMovieArchetypeOx.REFERENCE, mass: 450 }))).model.parts,
    );
    for (const id of ["leftHorn", "rightHorn", "leftEar", "rightEar"])
      assert.ok(parts.has(id), id);
  });

  test("is polled on request, and then offers no place between horns", (): void => {
    const { model } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeOx.create({
      ...AutoMovieArchetypeOx.REFERENCE, mass: 450, horns: false,
    })));
    const parts = ids(model.parts);
    for (const id of ["leftHorn", "rightHorn"]) assert.ok(!parts.has(id), id);
    const sites = ids(model.affordances);
    assert.ok(!sites.has("horns"));
    for (const id of ["poll", "hind"]) assert.ok(sites.has(id), id);
  });

  test("reports independent yoke and pack fields with an invalid lead and mass", (): void => {
    const hook = { radius: 0.01, opening: 0.06, depth: 0.05 };
    const found = new Set(
      paths(
        compiler.model.compile(AutoMovieArchetypeOx.create({ ...AutoMovieArchetypeOx.REFERENCE,
          mass: 0,
          lead: {
            width: 0.03,
            thickness: 0,
            leadLength: 0.7,
            leadRadius: 0.005,
          },
          equipment: {
            yoke: {
              width: 0,
              radius: 0.03,
              neckAt: 0.1,
              clearance: 0.01,
              hook,
            },
            pack: {
              length: 0,
              width: 0.1,
              thickness: 0,
              railRadius: 0.015,
              clearance: 0.01,
              hook,
            },
          },
        })),
      ),
    );
    for (const path of [
      "fixed.mass",
      "fixed.lead.thickness",
      "fixed.yoke.width",
      "fixed.pack.length",
      "fixed.pack.thickness",
    ])
      assert.ok(found.has(path), path);
  });
});
