import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeArticulatedBody } from "./AutoMovieArchetypeArticulatedBody";

const port = (x: number, y: number, z: number) => ({
  frame: { type: "turns" as const, xyz: [x, y, z] as const, turns: [] },
  accepts: "both" as const,
});

function link() {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.04, depth: 0.04 },
      material: "wood",
      color: "#8a6d4b",
      roughness: 0.7,
      weight: { type: "measured", kg: 0.2 },
    },
    ports: {
      root: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "base" },
      tip: { frame: { type: "turns", xyz: [0.4, 0, 0], turns: [] }, accepts: "support" },
    },
    sites: {
      end: AutoMovieArchetypeContact.point({ frame: { type: "turns", xyz: [0.4, 0, 0], turns: [] } }),
    },
  });
}

test("articulated body mounts chains, mirrored limb pairs and wearer declarations", () => {
  const body = AutoMovieArchetypePart.frame({
    neck: port(0, 0.2, 0),
    left: port(0.1, 0, 0),
    right: port(-0.1, 0, 0),
  });
  const part = AutoMovieArchetypeArticulatedBody.part({
    base: "torso",
    body,
    wearerSurface: "torso",
    chains: {
      neck: {
        at: AutoMovieArchetypePart.ref("torso", "neck"),
        links: {
          neck: {
            part: link(),
            demand: { mount: "root" },
            joint: { type: "hinge", range: [-30, 30] },
            publish: { ports: { neckTip: "tip" }, sites: { neckEnd: "end" } },
            tip: "tip",
          },
        },
      },
    },
    limbs: {
      arm: {
        left: AutoMovieArchetypePart.ref("torso", "left"),
        right: AutoMovieArchetypePart.ref("torso", "right"),
        links: {
          arm: {
            part: link(),
            demand: { mount: "root" },
            joint: { type: "hinge", range: [-45, 45] },
            publish: { ports: { armTip: "tip" }, sites: { armEnd: "end" } },
            tip: "tip",
          },
        },
        names: { left: { arm: "leftArm" }, right: { arm: "rightArm" } },
      },
    },
  });
  assert.equal(part.wearerSurface, "torso");
  assert.equal(part.uses.armRight!.mirror, "x");
  assert.equal(part.uses.armLeft!.part, part.uses.armRight!.part);
  const compiler = new AutoMovieCompiler();
  try {
    const products = readPartProducts(compiler, part);
    assert.deepEqual(products.errors, []);
    assert.ok(products.ports?.armTipLeft);
    assert.ok(products.ports?.armTipRight);
    assert.ok(products.sites?.some(({ id }) => id === "armEndLeft"));
    assert.ok(products.sites?.some(({ id }) => id === "armEndRight"));
    assert.ok(Object.hasOwn(products.controls ?? {}, "leftArm"));
    assert.ok(Object.hasOwn(products.controls ?? {}, "rightArm"));
  } finally {
    compiler.close();
  }
  const fixture = openPartFixture({ thing: part });
  try {
    assertTriple(fixture.port("thing", "armTipLeft").at, [0.5, 0, 0], "left tip");
    assertTriple(fixture.port("thing", "armTipRight").at, [-0.5, 0, 0], "right tip");
  } finally {
    fixture.close();
  }
});

test("articulated body keeps a faulty chain demand for findings", () => {
  const part = AutoMovieArchetypeArticulatedBody.part({
    base: "torso",
    body: AutoMovieArchetypePart.frame({ neck: port(0, 0.2, 0) }),
    chains: {
      head: {
        at: AutoMovieArchetypePart.ref("torso", "neck"),
        links: {
          head: {
            part: link(),
            demand: { mount: "missing" },
            joint: { type: "hinge", range: [-30, 30] },
            tip: "tip",
          },
        },
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "reference" && path.includes("head") && value === "missing",
    ));
  } finally {
    compiler.close();
  }
});

test("articulated body preserves colliding chain and spine occurrences as conflict variants", () => {
  const part = AutoMovieArchetypeArticulatedBody.part({
    base: "torso",
    body: AutoMovieArchetypePart.frame({ neck: port(0, 0.2, 0), back: port(0, -0.2, 0) }),
    spine: {
      at: AutoMovieArchetypePart.ref("torso", "back"),
      links: { seg: { part: link(), demand: { mount: "root" }, tip: "tip" } },
    },
    chains: {
      spine: {
        at: AutoMovieArchetypePart.ref("torso", "neck"),
        links: { seg: { part: link(), demand: { mount: "root" }, tip: "tip" } },
      },
    },
  });
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.uses?.spine,
    ),
  );
  assert.ok(
    part.variants?.some(
      (variant) => Array.isArray(variant.when) && variant.when.length === 0 && variant.joins?.["mount:spine"],
    ),
  );
});

test("articulated body publishes wearerRings for section queries, reports missing rings and forwards draw/ground", () => {
  const torso = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.25, height: 0.5, depth: 0.125 },
      material: "wood",
      color: "#808080",
      roughness: 0.5,
      weight: { type: "measured", kg: 4 },
    },
    ports: {
      base: port(0, 0, 0),
      neck: port(0, 0.25, 0),
      left: port(0.125, 0, 0),
      right: port(-0.125, 0, 0),
    },
  });
  const part = AutoMovieArchetypeArticulatedBody.part({
    base: "torso",
    body: torso,
    wearerSurface: "torso",
    draw: { family: "body-test", units: { h: "m" }, fixed: { h: 0.5 } },
    ground: { stands: true },
    wearerRings: {
      waist: {
        points: [
          { x: -0.125, y: 0.1, z: -0.0625 },
          { x: 0.125, y: 0.1, z: -0.0625 },
          { x: 0.125, y: 0.1, z: 0.0625 },
          { x: -0.125, y: 0.1, z: 0.0625 },
        ],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
        faces: [0, 1],
      },
    },
  });
  assert.deepEqual(part.ground, { stands: true });
  assert.equal(part.draw?.family, "body-test");
  const model = AutoMovieArchetypePart.model("mannequin", AutoMovieArchetypePart.use(part));
  const compiler = new AutoMovieCompiler();
  try {
    const section = compiler.model.product(model, { type: "section", name: "waist" });
    assert.ok(section.success);
    assert.deepEqual(section.value.shape, { width: 0.25, depth: 0.125 });
    const missing = compiler.model.product(model, { type: "section", name: "missing" });
    assert.equal(missing.success, false);
    assert.deepEqual(missing.errors[0]?.segments.slice(-2), ["wearerRings", "missing"]);
  } finally {
    compiler.close();
  }
});
