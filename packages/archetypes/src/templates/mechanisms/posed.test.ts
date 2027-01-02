import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePosed } from "./AutoMovieArchetypePosed";

const frame = (xyz: readonly [number, number, number]) => ({
  xyz, xyzw: [0, 0, 0, 1] as readonly [number, number, number, number],
});
const port = (xyz: readonly [number, number, number]) => ({
  frame: frame(xyz), accepts: "both" as const,
});

const doorLeaf = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.4, height: 1, depth: 0.02 },
    material: "oak", weight: { type: "measured", kg: 5 },
  },
  ports: { base: port([0, 0, 0]), middle: port([0, 0, 0]) },
});

function door(axis: readonly [number, number, number]): IAutoMoviePartAssembly {
  return AutoMovieArchetypePosed.part({
    base: "frame",
    bodies: {
      frame: { members: {} },
      door: {
        members: {
          leaf: {
            part: doorLeaf,
            demand: { mount: "base" },
            place: frame([0, 1, 0]),
            publish: { ports: { middle: "middle" } },
          },
        },
      },
    },
    joints: {
      door: {
        on: "frame",
        moves: "door",
        axis: frame(axis),
        joint: { type: "hinge", range: [0, 90] },
      },
    },
    publish: { ports: { middle: AutoMovieArchetypePart.ref("door/leaf", "middle") } },
  });
}

test("posed turns a door set off its upright axis and leaves its middle at rest", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const movable = door([0.4, 1, 0]);
    const rest = readPartProducts(compiler, movable);
    assert.deepEqual(rest.errors, []);
    assert.deepEqual(rest.ports?.middle?.xyz, [0, 1, 0]);
    const turned = readPartProducts(compiler, movable, { door: 90 });
    assert.deepEqual(turned.errors, []);
    assertTriple(turned.ports!.middle!.xyz, [0.4, 1, 0.4], "turned middle", 1e-12);
    assert.deepEqual(Object.keys(turned.controls ?? {}), ["door"]);
    assert.deepEqual(Object.keys(movable.controls ?? {}), ["door"]);

    const centered = door([0, 1, 0]);
    const still = readPartProducts(compiler, centered, { door: 90 });
    assert.deepEqual(still.errors, []);
    assert.deepEqual(still.ports?.middle?.xyz, [0, 1, 0]);
  } finally {
    compiler.close();
  }
});

test("posed reports an unplaced body and keeps the placed bodies", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypePosed.part({
      base: "frame",
      bodies: {
        frame: { members: {} },
        door: {
          members: {
            leaf: { part: doorLeaf, demand: { mount: "base" }, place: frame([0, 1, 0]) },
          },
        },
        stray: {
          members: {
            loose: { part: doorLeaf, demand: { mount: "base" }, place: frame([1, 0, 0]) },
          },
        },
      },
      joints: {
        door: {
          on: "frame",
          moves: "door",
          axis: frame([0.4, 1, 0]),
          joint: { type: "hinge", range: [0, 90] },
        },
      },
    });
    const result = readPartProducts(compiler, part);
    assert.ok(result.errors.length > 0);
    assert.ok(result.ports?.base);
  } finally {
    compiler.close();
  }
});

test("posed keeps a draw expression in a member place on the body frame", () => {
  const part = AutoMovieArchetypePosed.part({
    base: "frame",
    bodies: {
      frame: { members: {} },
      door: {
        members: {
          leaf: {
            part: doorLeaf,
            demand: { mount: "base" },
            place: {
              xyz: [{ dimension: "offset" }, 1, 0],
              xyzw: [0, 0, 0, 1],
            },
          },
        },
      },
    },
  });
  const body = part.uses.door?.part;
  assert.equal(body?.type, "frame");
  if (body?.type === "frame") {
    assert.deepEqual(body.ports.leaf?.frame, {
      xyz: [{ dimension: "offset" }, 1, 0],
      xyzw: [0, 0, 0, 1],
    });
  }
});

test("posed forwards optional draw and ground declarations", () => {
  const draw = { family: "posed-test", units: { offset: "m" }, fixed: { offset: 0.1 } } as const;
  const ground = { stands: true };
  const part = AutoMovieArchetypePosed.part({
    base: "frame",
    bodies: { frame: { members: {} } },
    publish: { draw, ground },
  });
  assert.deepEqual(part.draw, draw);
  assert.deepEqual(part.ground, ground);
});
