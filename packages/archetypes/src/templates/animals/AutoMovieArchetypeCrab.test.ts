import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCrab } from "./AutoMovieArchetypeCrab";

test("Crab part returns a reusable assembly with its public base and preserves authored inputs", () => {
  const assembly = AutoMovieArchetypeCrab.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base]);
  const symbolic = AutoMovieArchetypeCrab.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'));
  const faulty = AutoMovieArchetypeCrab.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"));
  assert.equal(AutoMovieArchetypePart.use(assembly, { mirror: "x" }).mirror, "x");
});

test("Crab preserves custom IJointedBuild bodies, limbs, colors and zero mass verbatim", () => {
  const custom = AutoMovieArchetypeCrab.part({
    width: 0.1,
    massKg: 0,
    colors: { shell: "#123456" },
    build: {
      bodies: [
        {
          id: "shell",
          color: "shell",
          shape: { type: "ellipsoid", radii: [0.5, 0.4, 1.0], at: [0, 0.5, 0] },
        },
        {
          id: "tail",
          color: "#2d3a52",
          shape: { type: "rod", radius: 0.2, from: [0, 0.5, -0.8], to: [0, 0.5, -1.6] },
          joint: { type: "hinge", id: "tailJoint1", at: [0, 0.5, -0.8], axis: [-1, 0, 0], along: [0, 0, -1], travel: 90, reverse: 0 },
        },
      ],
      limbs: AutoMovieArchetypeCrab.BUILD.limbs.slice(1),
    },
  });
  assert.equal(custom.totalKg, 0);
  assert.ok(custom.uses.shell !== undefined);
  assert.ok(custom.uses.tail !== undefined);
  assert.equal(custom.joins.tailJoint1?.type, "hinge");
  assert.equal((custom.uses.shell!.part as { readonly element: { readonly color?: string } }).element.color, "#123456");
});
