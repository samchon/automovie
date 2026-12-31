import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeParachuteCanopy } from "./AutoMovieArchetypeParachuteCanopy";

test("declares an open parachute canopy with harness, lines, risers and middle sites", () => {
  const part = AutoMovieArchetypeParachuteCanopy.part();
  assert.equal(part.type, "assembly");
  for (const name of ["base", "top"]) assert.ok(part.ports?.[name], name);
  const siteNames = Object.keys(part.sites ?? {});
  for (const name of [
    "harness",
    "middle",
    "left0 held",
    "right3 held",
  ]) {
    assert.ok(siteNames.includes(name), name);
  }
  readObjects({ canopy: part }, ({ site, weigh }) => {
    assert.ok(weigh("canopy").mass > AutoMovieArchetypeParachuteCanopy.REFERENCE.mass);
    assertTriple(site("canopy", "harness").at, [0, 0, 0], "harness");
  });
});

test("passes symbolic dimensions and faulty authored values to the compiler unchanged", () => {
  const symbolic = AutoMovieArchetypeParachuteCanopy.part({ radius: { dimension: "radius" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"radius"'));
  const faulty = AutoMovieArchetypeParachuteCanopy.part({ radius: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(AutoMovieArchetypeParachuteCanopy.part(), { mirror: "x" }).mirror, "x");
});
