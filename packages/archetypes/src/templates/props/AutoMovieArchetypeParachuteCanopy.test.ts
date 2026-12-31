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
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      for (const index of [0, 1, 2, 3] as const) {
        const radians = (index * 22.5 * Math.PI) / 180;
        assertTriple(
          site("canopy", `${side}${index} held`).at,
          [sign * 0.225 * Math.cos(radians), 0.4, 0.225 * Math.sin(radians)],
          `${side}${index} held`,
          1e-12,
        );
      }
    }
  });
});

test("keeps symbolic trig, dimensions and faulty authored values for the compiler", () => {
  const symbolic = AutoMovieArchetypeParachuteCanopy.part({ radius: { dimension: "radius" } });
  const encoded = JSON.stringify(symbolic);
  assert.ok(encoded.includes('"dimension":"radius"'));
  assert.ok(encoded.includes('"function":"cos"'));
  assert.ok(encoded.includes('"function":"sin"'));
  const faulty = AutoMovieArchetypeParachuteCanopy.part({ radius: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(AutoMovieArchetypeParachuteCanopy.part(), { mirror: "x" }).mirror, "x");
});
