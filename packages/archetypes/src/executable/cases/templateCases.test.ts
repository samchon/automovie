import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { accordionBellows } from "./internal/accordionBellows";
import { luteBody } from "./internal/luteBody";
import { rotaryFan } from "./internal/rotaryFan";

test("accordion bellows stay on both boards throughout the stroke without adding a solid", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = accordionBellows();
    const { webs, ...boards } = part;
    const bare = readPartProducts(compiler, boards);
    const full = readPartProducts(compiler, part);
    assert.deepEqual(full.errors, []);
    assert.deepEqual(full.solids, bare.solids);
    assert.deepEqual(full.weight, bare.weight);
    requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("accordion", AutoMovieArchetypePart.use(part))]));
    const reader = requireArchetypeFixture(compiler.parts.prepare("accordion", {
      ports: ["lowerEdge", "upperEdge"], controls: ["extend"],
    }));
    try {
      assert.ok(reader.webs);
      for (const extend of [0, 0.08, 0.16, 0]) {
        const { ports } = requireArchetypeFixture(reader.pose({ extend }));
        const { positions } = requireArchetypeFixture(reader.webs({ extend })).bellows!;
        const at = (i: number) => [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!] as const;
        assertTriple(at(0), ports.lowerEdge!.xyz, "fixed corner");
        assertTriple(at(1), ports.upperEdge!.xyz, "moving corner");
        assertTriple(at(2), [0.12, 0.01, 0.08], "lower edge");
        assertTriple(at(3), [0.12, 0.09 + extend, 0.08], "upper edge");
      }
    } finally {
      reader.close();
    }
    const bellows = webs!.bellows!;
    const lines = bellows.lines.map((line, i) => i === 1 ? line.slice(1) : line);
    const torn = readPartProducts(compiler, { ...boards, webs: { bellows: { ...bellows, lines } } });
    assert.ok(torn.errors.some(({ kind, path, value }) =>
      kind === "range" && path.includes("bellows") && path.endsWith("lines[1]") && value === 1));
    assert.deepEqual(torn.solids, bare.solids);
  } finally {
    compiler.close();
  }
});

test("lute body separates sound hole size from cavity depth and retains the back on a bad cut", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const weigh = (depth: number, opening: number): number => {
      const body = readPartProducts(compiler, luteBody(depth, opening));
      assert.deepEqual(body.errors, []);
      assertTriple(body.ports!.belly!.xyz, [0, 0, depth / 2], "belly");
      assertTriple(body.ports!.back!.xyz, [0, 0, -depth / 2], "back");
      assert.ok(Math.abs(body.bounds!.size.z - depth - 0.008) < 1e-9);
      return body.weight!.mass;
    };
    const original = weigh(0.08, 0.03);
    const deep = weigh(0.1, 0.03);
    // Trapezoids of the outer and inner profiles give 908 and 800.75 cm².
    assert.ok(Math.abs(deep - original - 0.010725 * 0.02 * 500) < 1e-8);
    const wide = weigh(0.1, 0.05);
    assert.ok(wide < deep);
    const bad = readPartProducts(compiler, luteBody(0.1, 0.18));
    assert.ok(bad.errors.some(({ path }) => path.includes("soundboard")));
    assert.ok(Object.keys(bad.solids!).some((name) => name.includes("back")));
  } finally {
    compiler.close();
  }
});

test("rotary fan carries each opposed pair about one axle and reports a blade beyond its clearance", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const weigh = (length: number, blades: 2 | 4): number => {
      const fan = rotaryFan(length, blades);
      const product = readPartProducts(compiler, fan);
      assert.deepEqual(product.errors, []);
      assert.equal(product.joints!.length, 1);
      const radius = 0.04 + length;
      assert.ok(Math.abs(product.bounds!.size.x - 2 * radius) < 1e-8);
      readPart(fan, (rotor) => {
        rotor.stands("right", [radius, 0, 0]);
        rotor.stands("left", [-radius, 0, 0]);
        if (blades === 4) {
          rotor.stands("front", [0, 0, radius]);
          rotor.stands("back", [0, 0, -radius]);
        }
        rotor.shifts("axle", { spin: 90 }, [0, 0, 0]);
        assertTriple(rotor.port("right", { spin: 90 }).at, [0, 0, -radius], "forward");
        assertTriple(rotor.port("right", { spin: -90 }).at, [0, 0, radius], "reverse");
      });
      return product.weight!.mass;
    };
    const pair = weigh(0.1, 2);
    const cross = weigh(0.1, 4);
    const large = weigh(0.15, 4);
    assert.ok(Math.abs(cross - pair - 0.0192) < 1e-9);
    assert.ok(Math.abs(large - cross - 0.0192) < 1e-9);
    const bad = readPartProducts(compiler, rotaryFan(0.18, 2));
    assert.equal(bad.errors.filter(({ path, kind }) => kind === "range" && path.endsWith("maxSize.x")).length, 2);
    assert.ok(Object.keys(bad.solids!).some((name) => name.includes("hub")));
  } finally {
    compiler.close();
  }
});
