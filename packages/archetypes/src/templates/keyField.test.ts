import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertBoundPart } from "../internal/test/archetypes/assertBoundPart";
import { assertTriple } from "../internal/test/archetypes/assertTriple";
import { readPart } from "../internal/test/archetypes/readPart";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";
import { portSites } from "../internal/test/parts/portSites";
import { readObjects } from "../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeKeyBank as Bank } from "../models/music/AutoMovieArchetypeKeyBank";
import { AutoMovieArchetypeKeyField as KeyField } from "./AutoMovieArchetypeKeyField";

test("three unrelated fillings keep their own contacts", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  for (const [name, shape, kg] of [
    ["piano", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["lift", { type: "sphere", radius: 0.03 }, 0.35],
    ["typewriter", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = A.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: A.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = KeyField.part({
      base: "base", body: A.frame({ socket: mount }),
      keys: { key: { ...slot, stroke: 0.012 } },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch"), name);
      product.refuses({ key: 0.013 });
    });
  }
});

test("a rigid cap takes one declared stroke along the socket axis", () => {
  const down = { frame: { xyz: [0, 0, 0], xyzw: [1, 0, 0, 0] }, accepts: "both" } as const;
  const face = { frame: { xyz: [0, 0.005, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } as const;
  const cap = A.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.01, depth: 0.08 },
      material: "wood", weight: { type: "measured", kg: 0.03 },
    },
    ports: { foot: down }, sites: { face },
  });
  const make = (stroke: Bank.Measure) => KeyField.part({
    base: "bed", body: A.frame({ socket: down }),
    keys: { tap: {
      part: cap, demand: { mount: "foot" }, at: A.ref("bed", "socket"),
      stroke, publish: { sites: { top: "face" } },
    } },
  });
  assertBoundPart("m", 0.012, make, {
    mass: 0.03, sites: { top: { at: [0, 0.005, 0], out: [0, 1, 0] } },
  });
  for (const stroke of [0.012, 0.018]) {
    const field = make(stroke);
    readObjects({ field }, ({ site }) => {
      for (const tap of [0, stroke / 2, stroke, 0])
        assertTriple(site("field", "top", { tap }).at, [0, 0.005 - tap, 0], "cap");
    });
    readPart(field, (p) => p.refuses({ tap: stroke + 0.001 }));
  }
});

test("a rotating bed carries one child press per named copy through edits and undo", () => {
  const key = Bank.key({ width: 0.02, height: 0.014, length: 0.1, stroke: { dimension: "dip" }, kg: 0.04 });
  const part = A.use(portSites({
    ...key, ports: { foot: A.ref("slot", "base") }, controls: { lower: { joint: "press" } },
    sites: { touch: A.ref("cap", "face") },
  }), {
    slot: { names: { ports: { base: "foot" }, controls: { press: "lower" }, sites: { face: "touch" } } },
    draw: { family: "button", units: { dip: "m" } },
  });
  const make = (dip: number) => {
    const socket = (x: number) => ({
      frame: { xyz: [x, 0, 0], xyzw: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] }, accepts: "support",
    } as const);
    const copies = [
      { key: "treble", values: { dip }, detail: "low", seed: 19 },
      { key: "bass", values: { dip: 0.006 }, detail: "high", seed: 7 },
    ] as const;
    const field = KeyField.part({
      base: "bed", body: A.frame({ left: socket(-0.02), right: socket(0.02) }),
      keys: { notes: {
        type: "pressed", part,
        copies: copies.map((copy) => ({ ...copy, at: A.ref("bed", copy.key === "bass" ? "left" : "right") })),
      } },
      publish: { ports: Object.fromEntries(copies.map(({ key }) => [key, A.ref("notes", "site:touch", key)])) },
    });
    assert.deepEqual(field.uses.notes?.copies, copies);
    assert.deepEqual(Object.keys(field.controls ?? {}), ["treble", "bass"]);
    assert.deepEqual(Object.values(field.joins).map((join) => join.type), ["fixed", "fixed"]);
    return field;
  };
  const compiler = new AutoMovieCompiler();
  try {
    for (const dip of [0.01, 0.016, 0.01]) {
      const field = make(dip);
      const played = readPartProducts(compiler, field, { treble: dip });
      assert.deepEqual(played.errors, []);
      assert.deepEqual(played.controls, { treble: dip, bass: 0 });
      assertTriple(played.ports!.treble!.xyz, [0.02, 0, 0.014 - dip], "treble");
      assertTriple(played.ports!.bass!.xyz, [-0.02, 0, 0.014], "bass");
      readPart(field, (p) => p.refuses({ treble: dip + 0.001 }, { bass: 0.007 }));
    }
  } finally {
    compiler.close();
  }
});
