import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact as Contact,
  AutoMovieArchetypeHeldTool as Tool,
  AutoMovieArchetypeLugWrench as Wrench,
  AutoMovieArchetypePart as A,
} from "../index";
import { declareServiceWrenchPart } from "../internal/part-templates/wheel-service/declareServiceWrenchPart";
import { comparePartProducts } from "../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

for (const radius of [0.015, -0.015])
  test(`compares the socket wrench at bar radius ${radius}`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const params = { barRadius: radius, gripPlace: 0.2 };
      const before = readPartProducts(compiler, declareServiceWrenchPart(params));
      const after = readPartProducts(compiler, Wrench.part(params));
      assert.equal(after.errors.length === 0, radius > 0);
      if (radius > 0) {
        const grip = after.sites?.find(({ id }) => id === "grip");
        assert.ok(grip?.surface?.type === "line");
        assert.equal(grip.surface.radius, 0.015);
        assert.equal(grip.frame.translation.y, 0.2);
        assert.equal(after.weight?.mass, 1.5);
      }
      const differences = Object.entries(comparePartProducts(before, after))
        .filter(([, changes]) => changes.length > 0);
      assert.deepEqual(differences, []);
    } finally {
      compiler.close();
    }
  });

test("removing an optional slot leaves no control, site or mass", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
    const handle = A.leaf({
      element: { shape: { type: "box", width: 0.3, height: 0.03, depth: 0.03 },
        material: "oak", weight: { type: "measured", kg: 1 } },
      ports: { pin: { frame, accepts: "both" } },
      sites: {
        grip: Contact.of({ frame, shape: { type: "grip", length: 0.2, radius: 0.015 } }),
        edge: Contact.of({ frame, shape: { type: "edge", length: 0.1 } }),
      },
    });
    for (const mount of ["pin", undefined, "missing"]) {
      const product = readPartProducts(compiler, Tool.part({
        base: "handle", handle,
        grips: { grip: A.ref("handle", "grip") },
        ends: { edge: A.ref("handle", "edge") },
        fittings: { guard: mount === undefined ? undefined : {
          part: handle, at: A.ref("handle", "pin"), demand: { mount },
          joint: { type: "hinge", range: [0, 90] },
          publish: { sites: { guardEdge: "edge" } },
        } },
      }));
      if (mount === "missing") {
        assert.ok(product.errors.some(({ path }) => path.endsWith("slot.demand.mount")));
        continue;
      }
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, mount === undefined ? 1 : 2);
      assert.equal(product.sites?.some(({ id }) => id === "guardEdge"), mount !== undefined);
      assert.deepEqual(product.controls, mount === undefined ? {} : { guard: 0 });
    }
  } finally {
    compiler.close();
  }
});
