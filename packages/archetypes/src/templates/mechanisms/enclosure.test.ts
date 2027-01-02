import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBlock } from "../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeEnclosure } from "./AutoMovieArchetypeEnclosure";

const MATTER = {
  material: "wood",
  color: "#8a6d4b",
  roughness: 0.7,
  weight: { type: "measured" as const, kg: 2 },
} as const;

function box(kg = 2) {
  return AutoMovieArchetypeBlock.part({
    width: 0.4,
    height: 1,
    depth: 0.08,
    matter: { ...MATTER, weight: { type: "measured", kg } },
  });
}

function hardware() {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.04, height: 0.04, depth: 0.02 },
      ...MATTER,
      weight: { type: "measured", kg: 0.1 },
    },
    ports: { base: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "base" } },
    sites: {
      grip: AutoMovieArchetypeContact.grip({
        frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
        length: 0.04,
        radius: 0.01,
      }),
    },
  });
}

test("enclosure mounts leaves and paired hardware with a clear aperture and couplings", () => {
  const latch = AutoMovieArchetypeCoupling.hold({
    id: "latchCatch",
    held: "leaf",
    at: 0,
    while: [],
  });
  const part = AutoMovieArchetypeEnclosure.part({
    base: "frame",
    body: box(),
    leaves: {
      leaf: {
        part: box(8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "right"),
        joint: { type: "hinge", range: [-90, 0] },
      },
    },
    hardware: {
      side: {
        exterior: {
          part: hardware(),
          demand: { mount: "base" },
          at: AutoMovieArchetypePart.ref("leaf", "left"),
          publish: { sites: { exteriorGrip: "grip" } },
        },
        interior: {
          part: hardware(),
          demand: { mount: "base" },
          at: AutoMovieArchetypePart.ref("leaf", "right"),
          publish: { sites: { interiorGrip: "grip" } },
        },
      },
    },
    aperture: {
      at: AutoMovieArchetypePart.ref("frame", "base"),
      shape: { type: "opening", width: 0.36, height: 0.9, depth: 0.08 },
    },
    latch,
  });
  assert.equal(part.rig?.couplings?.length, 1);
  assert.deepEqual(part.rig?.couplings?.[0], latch);
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    assert.ok(result.sites?.some(({ id }) => id === "aperture"));
    assert.ok(result.sites?.some(({ id }) => id === "exteriorGrip"));
    assert.ok(result.sites?.some(({ id }) => id === "interiorGrip"));
    assert.ok(Object.hasOwn(result.controls ?? {}, "leaf"));
  } finally {
    compiler.close();
  }
});

test("enclosure preserves invalid coupling and leaf demand values for findings", () => {
  const deadbolt = AutoMovieArchetypeCoupling.hold({
    id: "deadboltCatch",
    held: "missing",
    while: [],
  });
  const part = AutoMovieArchetypeEnclosure.part({
    base: "frame",
    body: box(),
    deadbolt,
    aperture: {
      at: AutoMovieArchetypePart.ref("frame", "base"),
      shape: { type: "opening", width: 0.36, height: 0.9, depth: 0.08 },
    },
  });
  assert.deepEqual(part.rig?.couplings, [deadbolt]);
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, AutoMovieArchetypeEnclosure.part({
      base: "frame",
      body: box(),
      leaves: {
        leaf: {
          part: box(),
          demand: { mount: "missing" },
          at: AutoMovieArchetypePart.ref("frame", "right"),
          joint: { type: "slide", range: [0, 0.5] },
        },
      },
      aperture: {
        at: AutoMovieArchetypePart.ref("frame", "base"),
        shape: { type: "opening", width: 0.36, height: 0.9, depth: 0.08 },
      },
    }));
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "reference" && path.includes("leaf") && value === "missing",
    ));
  } finally {
    compiler.close();
  }
});

test("enclosure preserves a leaf colliding with the aperture frame as a conflict variant", () => {
  const part = AutoMovieArchetypeEnclosure.part({
    base: "frame",
    body: box(),
    leaves: {
      aperture: {
        part: box(),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "right"),
        joint: { type: "hinge", range: [-90, 0] },
      },
    },
    aperture: {
      at: AutoMovieArchetypePart.ref("frame", "base"),
      shape: { type: "opening", width: 0.36, height: 0.9, depth: 0.08 },
    },
  });
  assert.ok(part.uses.aperture);
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.uses?.aperture,
    ),
  );
});

test("enclosure keeps paired hardware aligned across opposite leaf faces under swing, arrays of couplings and draw/ground", () => {
  const latch = AutoMovieArchetypeCoupling.hold({ id: "latchCatch", held: "leaf", at: 0, while: [] });
  const deadbolt = AutoMovieArchetypeCoupling.hold({ id: "deadboltCatch", held: "leaf", at: 0, while: [] });
  const door = AutoMovieArchetypeEnclosure.part({
    base: "frame",
    body: box(),
    draw: { family: "enclosure-test", units: { gap: "m" }, fixed: { gap: 0.002 } },
    ground: { stands: true },
    leaves: {
      leaf: {
        part: box(8),
        demand: { mount: "base" },
        at: AutoMovieArchetypePart.ref("frame", "right"),
        joint: { type: "hinge", range: [-90, 0] },
      },
    },
    hardware: {
      handle: {
        exterior: {
          part: AutoMovieArchetypePart.use(hardware(), { slot: { names: { ports: { pin: "base" }, sites: { touch: "grip" } } } }),
          demand: { mount: "pin" },
          at: AutoMovieArchetypePart.ref("leaf", "front"),
          publish: { sites: { extGrip: "touch" } },
        },
        interior: {
          part: AutoMovieArchetypePart.use(hardware(), { slot: { names: { ports: { pin: "base" }, sites: { touch: "grip" } } } }),
          demand: { mount: "pin" },
          at: AutoMovieArchetypePart.ref("leaf", "back"),
          publish: { sites: { intGrip: "touch" } },
        },
      },
    },
    aperture: {
      at: AutoMovieArchetypePart.ref("frame", "base"),
      shape: { type: "opening", width: 0.36, height: 0.9, depth: 0.08 },
    },
    latch: [latch],
    deadbolt: [deadbolt],
    publish: {
      rig: {
        channels: [{ id: "lock", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      },
    },
  });
  assert.deepEqual(door.ground, { stands: true });
  assert.equal(door.draw?.family, "enclosure-test");
  assert.deepEqual(door.rig?.channels?.map(({ id }) => id), ["lock"]);
  assert.deepEqual(door.rig?.couplings?.map(({ id }) => id), ["latchCatch", "deadboltCatch"]);
  const compiler = new AutoMovieCompiler();
  try {
    const rest = readPartProducts(compiler, door);
    const swung = readPartProducts(compiler, door, { leaf: -90 });
    assert.deepEqual(rest.errors, []);
    assert.deepEqual(swung.errors, []);
    for (const product of [rest, swung]) {
      const ext = product.sites?.find(({ id }) => id === "extGrip")?.frame.translation;
      const int = product.sites?.find(({ id }) => id === "intGrip")?.frame.translation;
      assert.ok(ext && int);
      assert.ok(Math.abs(ext.x - int.x) <= 1e-6);
      assert.ok(Math.hypot(ext.x - int.x, ext.y - int.y, ext.z - int.z) > 0.05);
    }
  } finally {
    compiler.close();
  }
});
