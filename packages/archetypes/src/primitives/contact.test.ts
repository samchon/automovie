import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact as Contact,
  AutoMovieArchetypeHeldTool as Tool,
  AutoMovieArchetypePart as A,
  AutoMovieArchetypeRunner as Runner,
} from "../index";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

test("states one grip in two unrelated compositions", () => {
  const frame = { xyz: [-0.1, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const pin = { xyz: [0, 0.015, 0], xyzw: [0, 0, 0, 1] } as const;
  const edge = { xyz: [0.16, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const grip = Contact.of({ frame, shape: { type: "grip", length: 0.2, radius: 0.015 } });
  const bar = A.leaf({
    element: {
      shape: { type: "box", width: 0.4, height: 0.03, depth: 0.03 },
      material: "wood", weight: { type: "measured", kg: 1 },
    },
    ports: {
      pin: { frame: pin, accepts: "support" },
      seat: { frame: { ...pin, xyz: [0, -0.015, 0] }, accepts: "base" },
      tip: { frame: edge, accepts: "both" },
    },
    sites: { grip, edge: Contact.of({ frame: edge, shape: { type: "edge", length: 0.08 } }) },
  });
  const cart = Runner.part({
    base: "skid", body: bar,
    gear: { bar: { at: A.ref("skid", "pin"), demand: { mount: "seat" }, part: bar } },
    sites: { grip: A.ref("bar", "grip") },
  });
  const shears = Tool.part({
    base: "bar", handle: bar,
    fittings: { blade: {
      at: A.ref("bar", "pin"), part: bar, demand: { mount: "seat", sites: { edge: { surface: "line" } } },
      joint: { type: "hinge", range: [0, 45] },
    } },
    grips: { grip: A.ref("bar", "grip"), other: A.ref("blade", "grip") },
    ends: { left: A.ref("bar", "edge"), right: A.ref("blade", "edge") },
    ports: { leftTip: A.ref("bar", "tip"), rightTip: A.ref("blade", "tip") },
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const thing of [cart, shears]) {
      const { sites, errors } = readPartProducts(compiler, thing);
      assert.deepEqual(errors, []);
      const held = sites?.find(({ id }) => id === "grip");
      assert.ok(held?.surface?.type === "line");
      assert.equal(held.surface.radius, 0.015);
      assert.deepEqual(held.surface.points.map(({ x }) => x), [-0.1, 0.1]);
      assert.equal(held.frame.translation.x, -0.1);
      assert.equal(held.frame.translation.y, thing === cart ? 0.03 : 0);
    }
    for (const blade of [0, 22.5, 45]) {
      const { ports, errors } = readPartProducts(compiler, shears, { blade });
      assert.deepEqual(errors, []);
      assert.deepEqual(ports?.leftTip?.xyz, [0.16, 0, 0]);
      const right = ports?.rightTip?.xyz;
      assert.ok(right);
      const angle = blade * Math.PI / 180;
      assert.ok(Math.abs(right[0] - 0.16 * Math.cos(angle)) < 1e-9);
      assert.ok(Math.abs(right[2] + 0.16 * Math.sin(angle)) < 1e-9);
    }
  } finally {
    compiler.close();
  }
});
