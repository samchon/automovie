import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertBoundPart } from "../../internal/test/archetypes/assertBoundPart";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeKeyField } from "./AutoMovieArchetypeKeyField";

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const DOWN = { xyz: [0, 0, 0], xyzw: [1, 0, 0, 0] } as const;

function plainKey(
  width: number,
  height: number,
  length: number,
  stroke: IAutoMovieModelDeclaration.IExpression<string>,
  kg: number,
): IAutoMoviePartAssembly {
  const half = height / 2;
  return AutoMovieArchetypePart.assemble({
    base: "slot",
    uses: {
      slot: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: IDENTITY, accepts: "base" },
        track: { frame: DOWN, accepts: "support" },
      })),
      cap: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width, height, depth: length },
          material: "plastic",
          weight: { type: "measured", kg },
        },
        ports: { mount: { frame: { xyz: [0, -half, 0], xyzw: DOWN.xyzw }, accepts: "base" } },
        sites: {
          face: {
            frame: { xyz: [0, half, 0], xyzw: IDENTITY.xyzw },
            surface: { type: "rectangle", width, depth: length },
          },
        },
      })),
    },
    joins: {
      press: { type: "slide", from: AutoMovieArchetypePart.ref("slot", "track"), to: AutoMovieArchetypePart.ref("cap", "mount"), range: [0, stroke] },
    },
    controls: { press: { joint: "press" } },
    ports: { base: AutoMovieArchetypePart.ref("slot", "base") },
    sites: { face: AutoMovieArchetypePart.ref("cap", "face") },
  });
}

test("three unrelated fillings keep their own contacts", () => {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  for (const [name, shape, kg] of [
    ["piano", { type: "box", width: 0.05, height: 0.1, depth: 0.12 }, 0.5],
    ["lift", { type: "sphere", radius: 0.03 }, 0.35],
    ["typewriter", { type: "tube", stations: [{ y: 0, outer: 0.03 }, { y: 0.1, outer: 0.02 }] }, 0.2],
  ] as const) {
    const filling = AutoMovieArchetypePart.leaf({
      element: { shape, material: "wood", weight: { type: "measured", kg } },
      ports: { root: mount },
      sites: { [name]: { frame, surface: { type: "point" } } },
    });
    const slot = {
      part: filling, demand: { mount: "root" }, at: AutoMovieArchetypePart.ref("base", "socket"),
      publish: { sites: { touch: name } },
    };
    const part = AutoMovieArchetypeKeyField.part({
      base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }),
      keys: { key: { ...slot, stroke: 0.012 } },
    });
    readPart(part, (product) => {
      assert.equal(product.weigh().mass, kg);
      assert.ok(product.sites().includes("touch"), name);
      product.refuses({ key: 0.013 });
    });
    assert.ok(part.sites?.touch);
  }
});

test("a rigid cap takes one declared stroke along the socket axis", () => {
  const down = { frame: { xyz: [0, 0, 0], xyzw: [1, 0, 0, 0] }, accepts: "both" } as const;
  const face = { frame: { xyz: [0, 0.005, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } as const;
  const cap = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.01, depth: 0.08 },
      material: "wood", weight: { type: "measured", kg: 0.03 },
    },
    ports: { foot: down }, sites: { face },
  });
  const make = (stroke: IAutoMovieModelDeclaration.IExpression<string>) => AutoMovieArchetypeKeyField.part({
    base: "bed", body: AutoMovieArchetypePart.frame({ socket: down }),
    keys: { tap: {
      part: cap, demand: { mount: "foot" }, at: AutoMovieArchetypePart.ref("bed", "socket"),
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
  const key = plainKey(0.02, 0.014, 0.1, { dimension: "dip" }, 0.04);
  const part = AutoMovieArchetypePart.use(portSites({
    ...key, ports: { foot: AutoMovieArchetypePart.ref("slot", "base") }, controls: { lower: { joint: "press" } },
    sites: { touch: AutoMovieArchetypePart.ref("cap", "face") },
  }), {
    slot: { names: { ports: { base: "foot" }, controls: { press: "lower" }, sites: { face: "touch" } } },
    draw: { family: "button", units: { dip: "m" } },
  });
  const make = (dip: number) => {
    const socket = (x: number) => ({
      frame: { xyz: [x, 0, 0], xyzw: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] }, accepts: "support",
    } as const);
    const copies = [
      { key: "treble", site: "trebleFace", values: { dip }, detail: "low", seed: 19 },
      { key: "bass", site: "bassFace", values: { dip: 0.006 }, detail: "high", seed: 7 },
    ] as const;
    const field = AutoMovieArchetypeKeyField.part({
      base: "bed", body: AutoMovieArchetypePart.frame({ left: socket(-0.02), right: socket(0.02) }),
      keys: { notes: {
        type: "pressed", part,
        copies: copies.map((copy) => ({ ...copy, at: AutoMovieArchetypePart.ref("bed", copy.key === "bass" ? "left" : "right") })),
      } },
      publish: { ports: Object.fromEntries(copies.map(({ key }) => [key, AutoMovieArchetypePart.ref("notes", "site:touch", key)])) },
    });
    assert.deepEqual(field.uses.notes?.copies, copies.map(({ site: _site, ...copy }) => copy));
    assert.deepEqual(Object.keys(field.controls ?? {}), ["treble", "bass"]);
    assert.deepEqual(Object.keys(field.sites ?? {}).sort(), ["bassFace", "trebleFace"]);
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
