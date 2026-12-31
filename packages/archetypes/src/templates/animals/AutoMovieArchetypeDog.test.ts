import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";

test("dog preserves measured cohorts and exposes a collar lead when worn", () => {
  readPart(AutoMovieArchetypeDog.part({ cohort: "pet" }), (dog) => {
    assert.ok(Math.abs(dog.weigh().mass - 22) <= 1e-6);
    assert.ok(dog.sites().includes("saddle"));
  });
  readPart(
    AutoMovieArchetypeDog.part({
      collar: { width: 0.03, thickness: 0.004, leadLength: 1.2, leadRadius: 0.005 },
    }),
    (dog) => {
      assert.ok(dog.sites().includes("lead"));
      assert.ok(dog.sites().includes("leadRing"));
    },
  );
});

test("dog accepts authored massKg including nonpositive fault input", () => {
  const custom = AutoMovieArchetypeDog.part({ massKg: 26, cohort: "show" });
  assert.ok(JSON.stringify(custom).includes("26"));
  const faulty = AutoMovieArchetypeDog.part({ massKg: 0 });
  assert.ok(JSON.stringify(faulty).includes('"totalKg":0'));
});
