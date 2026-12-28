import type { IAutoMovieCompilerReference, IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CAT_SPECIES } from "../../internal/quadruped-anatomy/CAT_SPECIES";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";

const COLLAR = {
  width: 0.02,
  thickness: 0.003,
  leadLength: 0.6,
  leadRadius: 0.004,
} as const;

function collectLeafEntries(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
  prefix = "",
): [string, string | undefined][] {
  if (!("type" in part)) return [];
  if (part.type === "leaf") return [[prefix, part.element.color]];
  if (part.type !== "assembly") return [];
  const out: [string, string | undefined][] = [];
  for (const [key, use] of Object.entries(part.uses)) {
    const next = prefix ? `${prefix}/${key}` : key;
    out.push(...collectLeafEntries(use.part, next));
  }
  return out;
}

describe("a deer", (): void => {
  test("grows symmetric antlers on an adult male unless disabled", (): void => {
    const buck = AutoMovieArchetypeDeer.part({ cohort: "boso-adult-male" });
    const shed = AutoMovieArchetypeDeer.part({ cohort: "boso-adult-male", antlers: false });
    const buckIds = collectLeafEntries(buck).map(([id]) => id);
    const shedIds = collectLeafEntries(shed).map(([id]) => id);
    assert.ok(buckIds.some((id) => id.includes("leftAntler")), "buck has left antler");
    assert.ok(buckIds.some((id) => id.includes("rightAntler")), "buck has right antler");
    assert.ok(!shedIds.some((id) => id.includes("Antler")), "shed deer has no antlers");
    const fixture = openPartFixture({ buck, shed });
    try {
      assertNear(fixture.extent("buck").min.y, 0, "buck floor");
      assert.ok(fixture.extent("buck").max.y > fixture.extent("shed").max.y, "antlers raise height");
    } finally {
      fixture.close();
    }
  });
});

describe("a dog", (): void => {
  test("stands on the floor across cohorts, scales with custom withersHeight, and adds collar lead on either side", (): void => {
    const { withersHeight, girth } = AutoMovieArchetypeDog.MODELS.pet;
    const fixture = openPartFixture({
      pet: AutoMovieArchetypeDog.part({ massKg: 22, cohort: "pet" }),
      show: AutoMovieArchetypeDog.part({ massKg: 22, cohort: "show" }),
      sled: AutoMovieArchetypeDog.part({ massKg: 22, cohort: "sled" }),
      puppy: AutoMovieArchetypeDog.part({
        massKg: 5,
        cohort: "pet",
        withersHeight: withersHeight! / 2,
      }),
      shortLead: AutoMovieArchetypeDog.part({
        massKg: 22,
        cohort: "pet",
        collar: { ...COLLAR, handHeight: 0.95, leadLength: 1.2 },
      }),
      longLead: AutoMovieArchetypeDog.part({
        massKg: 22,
        cohort: "pet",
        collar: { ...COLLAR, handHeight: 0.95, leadLength: 1.8 },
      }),
      rightLead: AutoMovieArchetypeDog.part({
        massKg: 22,
        cohort: "pet",
        collar: { ...COLLAR, handHeight: 0.4, leadLength: 1.2, side: "right" },
      }),
    });
    try {
      for (const cohort of ["pet", "show", "sled"] as const) {
        assertNear(fixture.extent(cohort).min.y, 0, `${cohort} floor`);
        assertNear(fixture.weigh(cohort).mass, 22, `${cohort} mass`);
      }
      assert.ok(!fixture.sites("pet").includes("lead"), "bare dog has no lead");
      assert.ok(fixture.extent("puppy").max.y < fixture.extent("pet").max.y * 0.7, "puppy shorter than pet");
      assertNear(fixture.weigh("puppy").mass, 5, "puppy mass");
      assert.ok(girth! > 0);

      const short = fixture.port("shortLead", "lead").at;
      const long = fixture.port("longLead", "lead").at;
      assertNear(short[1], 0.95, "short lead handHeight", );
      assertNear(long[1], 0.95, "long lead handHeight");
      assert.ok(short[0] > 0 && long[0] > short[0], "longer lead reaches farther on left");

      const right = fixture.port("rightLead", "lead").at;
      assert.ok(right[0] < 0, "right lead on -X");
      assertNear(right[1], 0.4, "right lead handHeight");
    } finally {
      fixture.close();
    }
  });
});

describe("the colors of an animal", (): void => {
  const OWN = "#010203";

  test("let an author color the coat, the horns, the ears and the antlers", (): void => {
    const ox = AutoMovieArchetypeOx.part({
      colors: { coat: OWN, tail: OWN, horns: OWN, ears: OWN },
    });
    const deer = AutoMovieArchetypeDeer.part({
      cohort: "boso-adult-male",
      colors: { antlers: OWN },
    });
    const stock: readonly (string | undefined)[] = Object.values(AutoMovieArchetypeOx.COLORS);
    const oxEntries = collectLeafEntries(ox);
    assert.ok(oxEntries.every(([, color]) => !stock.includes(color)), "ox overrides stock colors");
    const deerEntries = collectLeafEntries(deer);
    const antlerColors = deerEntries
      .filter(([id]) => id.includes("Antler"))
      .map(([, color]) => color);
    assert.ok(antlerColors.length > 0 && antlerColors.every((color) => color === OWN), "deer antler color");
  });
});

describe("a cat, a camel and an ox", (): void => {
  test("keep reference mass, allow custom cat size, camel cohorts, and polled ox", (): void => {
    const fixture = openPartFixture({
      blackCat: AutoMovieArchetypeCat.part({
        colors: { coat: "#222222", tail: "#222222" },
      }),
      kitten: AutoMovieArchetypeCat.part({ massKg: 2, withersHeight: 0.2 }),
      camel: AutoMovieArchetypeCamel.part({ massKg: 420 }),
      hornedOx: AutoMovieArchetypeOx.part({ massKg: 450 }),
      polledOx: AutoMovieArchetypeOx.part({ massKg: 450, horns: false }),
    });
    try {
      assertNear(fixture.weigh("blackCat").mass, CAT_SPECIES.cohorts.adult.bareMass!, "cat reference mass");
      assertNear(fixture.weigh("kitten").mass, 2, "kitten mass");
      assert.ok(fixture.extent("kitten").max.y < fixture.extent("blackCat").max.y, "kitten shorter");

      assertNear(fixture.extent("camel").min.y, 0, "camel floor");
      assertNear(fixture.weigh("camel").mass, 420, "camel mass");

      assert.ok(fixture.sites("hornedOx").includes("horns"), "horned ox has horns site");
      assert.ok(!fixture.sites("polledOx").includes("horns"), "polled ox lacks horns site");
      for (const id of ["poll", "hind"] as const)
        assert.ok(fixture.sites("polledOx").includes(id), `polled ox keeps ${id}`);
    } finally {
      fixture.close();
    }
  });
});
