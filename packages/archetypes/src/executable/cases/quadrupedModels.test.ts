import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

const COLLAR = {
  width: 0.02,
  thickness: 0.003,
  leadLength: 0.6,
  leadRadius: 0.004,
} as const;

const ids = (parts: readonly { id: string }[]): Set<string> =>
  new Set(parts.map(({ id }) => id));

const paths = (result: {
  success: boolean;
  errors?: readonly { path: string }[];
}): string[] => {
  assert.equal(result.success, false);
  return result.errors!.map(({ path }) => path).sort();
};

describe("a deer", (): void => {
  test("grows symmetric antlers and tines on an adult male unless disabled", (): void => {
    const buck = ids(
      requireArchetypeFixture(
        AutoMovieArchetypeDeer.create({ cohort: "boso-adult-male" }),
      ).parts,
    );
    const tines = (side: string): number =>
      [...buck].filter((id) => id.startsWith(`${side}AntlerTine`)).length;
    assert.ok(buck.has("leftAntler") && buck.has("rightAntler"));
    assert.ok(tines("left") > 0);
    assert.equal(tines("left"), tines("right"));

    const shed = requireArchetypeFixture(
      AutoMovieArchetypeDeer.create({
        cohort: "boso-adult-male",
        antlers: false,
      }),
    );
    assert.ok(!shed.parts.some(({ id }) => id.includes("Antler")));
  });

  test("refuses antlers on a female and a lead without authored mass together", (): void => {
    assert.deepEqual(
      paths(
        AutoMovieArchetypeDeer.create({
          cohort: "boso-adult-female",
          antlers: true,
          lead: {
            width: 0.04,
            thickness: 0.004,
            leadLength: 1.2,
            leadRadius: 0.005,
          },
        }),
      ),
      ["$input.antlers", "$input.mass"],
    );
  });
});

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function dog(input: Omit<AutoMovieArchetypeDog.IParams, "location">, seed?: number) {
  return compiler.model.compile(AutoMovieArchetypeDog.create({
    location: { file: "src/executable/cases/quadrupedModels.test.ts", line: 76, column: 33 },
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
    assert.equal(led.cells.size, 2 + 32);
    assert.equal(led.affordances[0]?.id, "lead");
    assert.ok(["leftEar", "rightEar"].every((id) => ids(bare.parts).has(id)));
  });

  test("refuses nonpositive dimensions, mass and out-of-range tempo together", () => {
    const errors = paths(dog({
      mass: 0, collar: { width: 0, thickness: 0, leadLength: 0, leadRadius: 0 }, tempo: 10,
    }, 1));
    assert.deepEqual(errors.map((path) => path.split(".").at(-1)), [
      "collarThickness", "collarWidth", "leadLength", "leadRadius", "mass", "tempo",
    ]);
  });

  test("keeps stated tempo and draws unspecified tempo only with a seed", () => {
    const tempo = (value?: number, seed?: number): number =>
      requireArchetypeFixture(dog({ mass: 22, cohort: "pet", tempo: value }, seed)).model.dimensions.tempo!;
    for (const stated of [-1, 0, 0.5, 1]) assert.equal(tempo(stated), stated);
    assert.ok(!dog({ mass: 22, cohort: "pet" }).success);
    const drawn = [1, 2, 3, 4, 5].map((seed) => tempo(undefined, seed));
    assert.ok(drawn.every((value) => value >= -1 && value <= 1));
    assert.ok(new Set(drawn).size > 1);
    assert.equal(tempo(undefined, 1), drawn[0]);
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
    dog({ mass: 22, cohort: "pet", tempo: 0, collar: { ...COLLAR, handHeight: 0.95, ...collar } });

  test("is a rein grasp as wide as the lead, held at the requested height on the dog's left", () => {
    const grip = (leadLength: number) => {
      const model = requireArchetypeFixture(led({ leadLength })).model;
      const site = model.affordances.find(({ id }) => id === "lead");
      assert.ok(site);
      return site;
    };
    const short = grip(1.2);
    const long = grip(1.8);
    assert.equal(short.kind, "rein");
    assert.ok(Math.abs(short.aperture! - 2 * COLLAR.leadRadius) < 1e-12);
    for (const grasp of [short, long])
      assert.ok(Math.abs(grasp.frame.translation.y - 0.95) < 1e-6);
    assert.ok(short.frame.translation.x > 0);
    assert.ok(long.frame.translation.x > short.frame.translation.x);
  });

  test("refuses a collar wider than the measured neck", () => {
    const result = led({ width: 10 });
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0]!.reason, /collar width/);
  });
});

describe("a dog's cohort", () => {
  const size = (cohort: "pet" | "show" | "sled" | undefined, seed?: number) => {
    const model = requireArchetypeFixture(dog({ mass: 22, cohort, tempo: 0 }, seed)).model;
    const d = model.dimensions;
    assert.ok(Math.abs(d.barrelWidthRadius! / d.barrelDepthRadius! - 9 / 11) < 1e-12);
    return [d.withersHeight, d.girth] as const;
  };
  const row = (cohort: "pet" | "show" | "sled") =>
    [AutoMovieArchetypeDog.MODELS[cohort].withersHeight, AutoMovieArchetypeDog.MODELS[cohort].girth] as const;

  test("keeps each named cohort's measurements and refuses a missing choice without a seed", () => {
    for (const cohort of ["pet", "show", "sled"] as const) assert.deepEqual(size(cohort), row(cohort));
    assert.ok(!dog({ mass: 22, tempo: 0 }).success);
  });
  test("draws one whole measured pair under a seed, the same each time", (): void => {
    const rows = (["pet", "show", "sled"] as const).map((cohort) =>
      row(cohort).join(),
    );
    for (const seed of [1, 2, 3, 4, 5]) {
      const drawn = size(undefined, seed);
      assert.ok(rows.includes(drawn.join()), drawn.join());
      assert.deepEqual(size(undefined, seed), drawn);
    }
  });
});

describe("a cat", (): void => {
  test("refuses a nonpositive mass on its field", (): void => {
    assert.deepEqual(paths(AutoMovieArchetypeCat.create({ mass: 0 })), [
      "$input.mass",
    ]);
  });
});

describe("a camel", (): void => {
  test("draws the same cohort dimensions from the same seed and refuses a nonpositive mass", (): void => {
    const first = requireArchetypeFixture(
      AutoMovieArchetypeCamel.create({ mass: 420 }, 17),
    );
    const second = requireArchetypeFixture(
      AutoMovieArchetypeCamel.create({ mass: 420 }, 17),
    );
    assert.equal(
      first.dimensions.withersHeight,
      second.dimensions.withersHeight,
    );
    assert.deepEqual(paths(AutoMovieArchetypeCamel.create({ mass: 0 })), [
      "$input.mass",
    ]);
  });
});

describe("an ox", (): void => {
  test("lays symmetric horns and ears", (): void => {
    const parts = ids(
      requireArchetypeFixture(AutoMovieArchetypeOx.create({ mass: 450 })).parts,
    );
    for (const id of ["leftHorn", "rightHorn", "leftEar", "rightEar"])
      assert.ok(parts.has(id), id);
  });

  test("reports independent yoke and pack fields with an invalid lead and mass", (): void => {
    const hook = { radius: 0.01, opening: 0.06, depth: 0.05 };
    const found = new Set(
      paths(
        AutoMovieArchetypeOx.create({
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
        }),
      ),
    );
    for (const path of [
      "$input.mass",
      "$input.lead.thickness",
      "$input.equipment.yoke.width",
      "$input.equipment.pack.length",
      "$input.equipment.pack.thickness",
    ])
      assert.ok(found.has(path), path);
  });
});
