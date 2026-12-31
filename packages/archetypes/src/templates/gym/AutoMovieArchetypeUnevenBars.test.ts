import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnevenBars } from "./AutoMovieArchetypeUnevenBars";

test("UnevenBars part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeUnevenBars.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeUnevenBars.part({ length: { dimension: "length" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"length"'));
  const faulty = AutoMovieArchetypeUnevenBars.part({ length: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("UnevenBars binds draw laws directly, omits sag when rigid, and forwards rail sites", () => {
  const flexible = AutoMovieArchetypeUnevenBars.part({ diagonal: 1.5 });
  assert.equal(flexible.base, "drawn");
  const drawn = flexible.uses["drawn"]!;
  assert.equal(drawn.draw?.family, "unevenBars");
  assert.equal(drawn.draw?.unseeded, "midpoint");
  assert.deepEqual(Object.keys(drawn.draw?.laws ?? {}).sort(), ["apart", "slant", "step"]);
  assert.equal(drawn.bindings?.["diagonal"], 1.5);
  assert.ok(drawn.bindings?.["sag"] !== undefined);
  assert.ok(flexible.sites?.["lowBar"]);
  assert.ok(flexible.sites?.["highBar"]);

  const rigid = AutoMovieArchetypeUnevenBars.part({ sag: false });
  assert.equal(rigid.uses["drawn"]!.bindings?.["sag"], undefined);
});
