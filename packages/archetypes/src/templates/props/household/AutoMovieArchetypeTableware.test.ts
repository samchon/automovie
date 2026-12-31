import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTableware } from "./AutoMovieArchetypeTableware";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test.each([
  [{}, 0.77, [undefined, 0.03, undefined]],
  [{ model: "sidePlate" }, 0.41, [undefined, 0.02, undefined]],
  [{ model: "joyn27" }, 0.71, [undefined, 0.025, undefined]],
  [{ model: "sunnyDay27" }, 0.59, [undefined, 0.028, undefined]],
  [{ kind: "platter" }, 0.52, [0.27, 0.03, 0.15]],
  [{ kind: "platter", model: "loft34" }, 0.965, [0.338, 0.031, 0.24]],
  [{ kind: "platter", model: "midas33" }, 0.78, [0.332, 0.038, 0.212]],
  [{ kind: "saucer" }, 0.106, [undefined, 0.014, undefined]],
] as const)("stands tableware %j at its recorded size and mass", (params, kg, size) => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTableware.part(params));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  assertNear(product.weight.mass, kg, "mass");
  assert.ok(product.bounds !== null);
  if (size[0] !== undefined) assertNear(product.bounds.size.x, size[0], "length");
  assertNear(product.bounds.size.y, size[1], "height");
  if (size[2] !== undefined) assertNear(product.bounds.size.z, size[2], "width");
});

test("tableware exposes top, underside and both rim edges", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTableware.part({ kind: "platter" }));
  assert.deepEqual(product.errors, []);
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["leftEdge", "rightEdge", "top", "underside"]);
});

test("tableware binds symbolic sizes and reports faulty ones", () => {
  const bound = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypeTableware.part({
        kind: "platter",
        length: { dimension: "length" },
        width: { dimension: "width" },
        height: { dimension: "height" },
        thickness: { dimension: "thickness" },
        corner: { dimension: "corner" },
      }),
      {
        draw: {
          family: "tableware-symbolic",
          units: AutoMovieArchetypeTableware.UNITS,
          fixed: { length: 0.3, width: 0.2, height: 0.04, thickness: 0.005, corner: 0.02 },
        },
      },
    ),
  );
  const literal = readPartProducts(
    compiler,
    AutoMovieArchetypeTableware.part({ kind: "platter", length: 0.3, width: 0.2, height: 0.04, thickness: 0.005, corner: 0.02 }),
  );
  assert.deepEqual(bound.errors, []);
  assert.ok(bound.bounds !== null && literal.bounds !== null);
  assert.ok(bound.weight !== null && literal.weight !== null);
  assertNear(bound.bounds.size.x, literal.bounds.size.x, "length");
  assertNear(bound.weight.mass, literal.weight.mass, "mass");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTableware.part({ diameter: -0.2 }));
  assert.ok(faulty.errors.length > 0, "negative diameter reports a finding");
});
