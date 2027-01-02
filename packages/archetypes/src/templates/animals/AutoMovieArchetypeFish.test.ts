import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";

test("Fish part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeFish.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeFish.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'));
  const faulty = AutoMovieArchetypeFish.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Fish places the dorsal fin on the requested section and omits it when out of range", () => {
  const placed = AutoMovieArchetypeFish.part({ dorsal: 1 });
  assert.ok(JSON.stringify(placed.groups?.[0]?.atFirst?.uses?.body).includes("dorsalMount"));

  const offBody = AutoMovieArchetypeFish.part({ dorsal: 6 });
  assert.ok(!JSON.stringify(offBody.groups?.[0]?.atFirst?.uses?.body).includes("dorsalMount"));
});

test("Fish specimen mode omits default totalKg when massKg is absent", () => {
  const specimen = AutoMovieArchetypeFish.part({ sizes: "specimen" });
  assert.equal(specimen.totalKg, undefined);
  assert.equal(specimen.groups?.[0]?.atFirst?.totalKg, undefined);
});
