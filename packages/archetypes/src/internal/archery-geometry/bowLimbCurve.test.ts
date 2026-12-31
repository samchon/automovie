import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { assertTriple } from "../test/archetypes/assertTriple";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";

for (const [label, horizontal, root, half, brace, travel, params] of [
  ...([0, 0.3] as const).map((root) => [
    root === 0 ? "stave" : "riser", false, root, 0.86, 0.2, 0.71 - (0.185 + 0.015), {
      kind: "longbow", sizes: "specimen", length: 1.72, depth: 0.03, brace: 0.185,
      mass: 0.9, draw: 400, nockHeight: 0.012,
      ...(root === 0 ? {} : { riserLength: 0.6 }),
      build: { drawLength: 0.71, riser: root === 0 ? null : 1.1 },
    },
  ] as const),
  ["stock", true, 0.02, 0.38, 0.127, 0.14, {
    kind: "crossbow", spanning: "stirrup", sizes: "specimen", length: 0.76, depth: 0.04,
    brace: 0.127, mass: 5, triggerTravel: 0.01, build: { travel: 0.14 },
  }],
] as const)
  test(`keeps both tips on their rotating chords and the taut string at the nock (${label})`, () => {
    const bow = AutoMovieArchetypeBow.create(params);
    const { line, site } = prepareArchetype(bow);
    const rest = site("nock");
    const pull = horizontal ? -1 : 1;
    for (const [name, side] of [["upper", 1], ["lower", -1]] as const) {
      const limb = `${name}Limb`;
      const original = bow.parts.find(({ id }) => id === limb)?.shape;
      const drawn = bow.formings?.find(({ part }) => part === limb)?.rows[1]?.shape;
      assert.ok(original?.type === "path" && drawn?.type === "path");
      assert.equal(original.points.length, 2);
      assert.deepEqual(drawn.points, original.points);
      assert.deepEqual(original.fixedEnds?.pull, { x: 0, y: 0, z: pull });
      assert.equal(original.fixedEnds?.travel, 0);
      assert.equal(original.fixedEnds?.segments, 8);
      assert.equal(drawn.fixedEnds?.segments, 8);
      const strand = bow.lines?.find(({ id }) => id === `string-${name}`);
      assert.deepEqual(strand?.from, { part: limb, offset: original.points[1] });
      const chord = Math.hypot(half - root, brace);
      for (const string of [0, travel / 2, travel]) {
        const state = { string: [string] };
        const { from, to, length } = line(`string-${name}`, state);
        const nock = site("nock", state);
        assertTriple([nock.x, nock.y, nock.z], [rest.x, rest.y, rest.z + pull * string], "draw", 1e-12);
        assertTriple([to.x, to.y, to.z], [nock.x, nock.y, nock.z], "at nock", 1e-12);
        const out = side * (horizontal ? from.x - rest.x : from.y - rest.y);
        const back = brace + pull * (from.z - rest.z);
        assert.ok(Math.abs(Math.hypot(out - root, back) - chord) <= 1e-12, "tip fixed to hinge");
        assert.ok(Math.abs(length - half) <= 1e-9, "half-string length");
        if (string === 0) {
          assert.ok(Math.abs(out - half) <= 1e-12);
          assert.ok(Math.abs(back - brace) <= 1e-12);
        } else {
          assert.ok(out < half && back > brace, "the tip turns toward the moving nock");
        }
      }
    }
  });
