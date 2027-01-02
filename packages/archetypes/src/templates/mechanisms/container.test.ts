import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFilling } from "../../primitives/media/AutoMovieArchetypeFilling";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeStream } from "../../primitives/media/AutoMovieArchetypeStream";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeContainer } from "./AutoMovieArchetypeContainer";

const MATTER = {
  material: "ceramic",
  color: "#d8d2c7",
  roughness: 0.4,
  weight: { type: "measured" as const, kg: 0.4 },
} as const;

function body() {
  return AutoMovieArchetypeBlock.part({
    width: 0.1,
    height: 0.12,
    depth: 0.1,
    matter: MATTER,
  });
}

function handle() {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.08, height: 0.02, depth: 0.02 },
      ...MATTER,
      weight: { type: "measured", kg: 0.06 },
    },
    ports: { base: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "base" } },
    sites: {
      grip: AutoMovieArchetypeContact.grip({
        frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
        length: 0.08,
        radius: 0.01,
      }),
    },
  });
}

test("container composes lid, handle, contents, pour and fracture", () => {
  const part = AutoMovieArchetypeContainer.part({
    base: "body",
    body: body(),
    lid: {
      part: body(),
      demand: { mount: "base" },
      at: AutoMovieArchetypePart.ref("body", "top"),
      joint: { type: "hinge", range: [-90, 0] },
    },
    handle: {
      part: handle(),
      demand: { mount: "base" },
      at: AutoMovieArchetypePart.ref("body", "right"),
      publish: { sites: { handleGrip: "grip" } },
    },
    contents: AutoMovieArchetypeFilling.part({
      room: { type: "box", width: 0.08, height: 0.1, depth: 0.08 },
      level: { share: 0.5 },
      mass: 0.2,
      look: { color: "#6b3e26", roughness: 0.2 },
    }),
    pour: {
      part: AutoMovieArchetypeStream.part({
        flow: 0.001,
        speed: 0.4,
        falls: 0.05,
        look: { color: "#6b3e26", roughness: 0.2 },
      }),
      demand: { mount: "base" },
      at: AutoMovieArchetypePart.ref("body", "left"),
      publish: { controls: { pour: "pouring" } },
    },
    fracture: 12,
    fragments: [{ id: "shards", uses: ["body"], sites: [] }],
  });
  assert.deepEqual(part.joins.contents, {
    type: "fixed",
    from: AutoMovieArchetypePart.ref("body", "base"),
    to: AutoMovieArchetypePart.ref("contents", "base"),
  });
  assert.deepEqual(part.flight, { outcome: { fracture: 12 } });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    assert.ok(result.sites?.some(({ id }) => id === "handleGrip"));
    assert.ok(Object.hasOwn(result.controls ?? {}, "lid"));
    assert.ok(Object.hasOwn(result.controls ?? {}, "pour"));
  } finally {
    compiler.close();
  }
});

test("container keeps symbolic and faulty authored values for compiler findings", () => {
  const fracture = { dimension: "energy" } as const;
  const part = AutoMovieArchetypeContainer.part({
    base: "body",
    body: body(),
    fracture,
  });
  assert.deepEqual(part.flight, { outcome: { fracture } });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, AutoMovieArchetypeContainer.part({
      base: "body",
      body: body(),
      handle: {
        part: handle(),
        demand: { mount: "missing" },
        at: AutoMovieArchetypePart.ref("body", "right"),
      },
    }));
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "reference" && path.includes("handle") && value === "missing",
    ));
  } finally {
    compiler.close();
  }
});

test("container preserves colliding join names as unconditional conflict variants", () => {
  const part = AutoMovieArchetypeContainer.part({
    base: "body",
    body: body(),
    lid: {
      part: body(),
      demand: { mount: "base" },
      at: AutoMovieArchetypePart.ref("body", "top"),
      joinName: "mount",
      joint: { type: "hinge", range: [-90, 0] },
    },
    handle: {
      part: handle(),
      demand: { mount: "base" },
      at: AutoMovieArchetypePart.ref("body", "right"),
      joinName: "mount",
    },
  });
  assert.ok(part.joins.mount);
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.joins?.mount,
    ),
  );
});

test("container forwards draw and ground declarations unchanged", () => {
  const draw = { family: "container-test", units: { height: "m" }, fixed: { height: 0.12 } } as const;
  const ground = { stands: true };
  const part = AutoMovieArchetypeContainer.part({
    base: "body",
    body: body(),
    draw,
    ground,
  });
  assert.deepEqual(part.draw, draw);
  assert.deepEqual(part.ground, ground);
});
