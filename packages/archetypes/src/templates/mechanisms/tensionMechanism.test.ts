import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBar } from "../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSpanLine } from "../../primitives/media/AutoMovieArchetypeSpanLine";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTensionMechanism } from "./AutoMovieArchetypeTensionMechanism";

const port = (x: number, y: number, z: number) => ({
  frame: { type: "turns" as const, xyz: [x, y, z] as const, turns: [] },
  accepts: "both" as const,
});

function limb() {
  return AutoMovieArchetypeBar.straight({
    length: 0.5,
    radius: 0.01,
    matter: {
      material: "wood",
      color: "#8a6d4b",
      roughness: 0.7,
      weight: { type: "measured", kg: 0.2 },
    },
  });
}

function linkage() {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.08, height: 0.02, depth: 0.02 },
      material: "steel",
      color: "#8899aa",
      roughness: 0.5,
      weight: { type: "measured", kg: 0.05 },
    },
    ports: {
      root: { frame: { type: "turns", xyz: [0, 0, 0], turns: [] }, accepts: "base" },
      tip: { frame: { type: "turns", xyz: [0.08, 0, 0], turns: [] }, accepts: "support" },
    },
  });
}

test("tension mechanism composes bending limbs, taut lines, catches and cranks", () => {
  const body = AutoMovieArchetypePart.frame({
    left: port(0, 0, 0),
    trigger: port(0.02, 0, 0),
    catch: port(0.4, 0.2, 0),
    crank: port(0.6, 0, 0),
  });
  const channel = AutoMovieArchetypeCoupling.channel({
    id: "draw",
    unit: "m",
    range: { least: 0, most: 0.1 },
    rest: 0,
  });
  const hold = AutoMovieArchetypeCoupling.hold({
    id: "catchHold",
    held: "catch",
    at: 0,
    while: [],
  });
  const part = AutoMovieArchetypeTensionMechanism.part({
    base: "frame",
    body,
    drive: { name: "bend" },
    limbs: {
      limb: {
        member: {
          part: limb(),
          demand: { mount: "base" },
          at: AutoMovieArchetypePart.ref("frame", "left"),
        },
        bend: { id: "flex", about: { x: 0, y: 0, z: 1 }, longest: 0.05, halvings: 2, turn: 20 },
      },
    },
    lines: {
      string: AutoMovieArchetypeSpanLine.taut({
        from: { at: AutoMovieArchetypePart.ref("limb", "top") },
        to: { at: AutoMovieArchetypePart.ref("catch", "tip") },
        radius: 0.002,
        color: "#222222",
        roughness: 0.5,
      }),
    },
    triggers: {
      trigger: {
        part: linkage(),
        demand: { mount: "root" },
        at: AutoMovieArchetypePart.ref("frame", "trigger"),
        joint: { type: "hinge", range: [-20, 20] },
      },
    },
    catches: {
      catch: {
        part: linkage(),
        demand: { mount: "root" },
        at: AutoMovieArchetypePart.ref("frame", "catch"),
        joint: { type: "slide", range: [-0.02, 0.02] },
      },
    },
    cranks: {
      crank: {
        part: linkage(),
        demand: { mount: "root" },
        at: AutoMovieArchetypePart.ref("frame", "crank"),
        joint: { type: "hinge", range: [-90, 90] },
        follows: { leader: "trigger", ratio: 1 },
      },
    },
    channels: [channel],
    couplings: [hold],
  });
  assert.ok(part.lines?.string);
  assert.ok(part.rig?.channels?.some(({ id }) => id === "draw"));
  assert.ok(part.rig?.couplings?.some(({ id }) => id === "catchHold"));
  assert.ok(part.rig?.couplings?.some(({ id }) => id === "crankFollows"));
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    for (const control of ["bend", "trigger", "catch", "crank"])
      assert.ok(Object.hasOwn(result.controls ?? {}, control), control);
  } finally {
    compiler.close();
  }
});

test("tension mechanism preserves faulty mounted linkage demands", () => {
  const part = AutoMovieArchetypeTensionMechanism.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame({ trigger: port(0, 0, 0) }),
    triggers: {
      trigger: {
        part: linkage(),
        demand: { mount: "missing" },
        at: AutoMovieArchetypePart.ref("frame", "trigger"),
        joint: { type: "hinge", range: [-20, 20] },
      },
    },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.ok(result.errors.some(({ kind, path, value }) =>
      kind === "reference" && path.includes("trigger") && value === "missing",
    ));
  } finally {
    compiler.close();
  }
});

test("tension mechanism merges flex and input channels and forwards draw/ground without losing invalid slide range", () => {
  const draw = { family: "tension-test", units: { pull: "m" }, fixed: { pull: 0.1 } } as const;
  const ground = { stands: true };
  const channel = AutoMovieArchetypeCoupling.channel({
    id: "draw",
    unit: "m",
    range: { least: 0, most: 0.1 },
    rest: 0,
  });
  const part = AutoMovieArchetypeTensionMechanism.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame({ catch: port(0.2, 0, 0) }),
    drive: { name: "bend" },
    channels: [channel],
    draw,
    ground,
    catches: {
      badSlide: {
        part: linkage(),
        demand: { mount: "root" },
        at: AutoMovieArchetypePart.ref("frame", "catch"),
        joint: { type: "slide", range: "endless" },
      },
    },
  });
  assert.deepEqual(part.draw, draw);
  assert.deepEqual(part.ground, ground);
  assert.deepEqual(part.rig?.channels?.map(({ id }) => id), ["bend", "draw"]);
  assert.equal(part.joins.badSlide?.type, "slide");
  assert.equal(part.joins.badSlide?.range, "endless");
});
