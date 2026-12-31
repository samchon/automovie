import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("mop stands on its pad at reference mass and height", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeMop.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.7, "mass");
  assertNear(product.bounds.size.y, 1.39, "height");
  assertNear(product.bounds.size.z, 0.12, "depth");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip", "lowerGrip", "upperGrip"]);
  assert.ok(typeof product.controls.tilt === "number" && typeof product.controls.roll === "number");
});

test("mop turns the pad on both swivel controls and reports faults", () => {
  const part = AutoMovieArchetypeMop.part({ swivel: 60 });
  const rest = readPartProducts(compiler, part);
  const tilted = readPartProducts(compiler, part, { tilt: 60 });
  const face = (product: typeof rest) => product.sites!.find(({ id }) => id === "face")!.frame.translation;
  assert.ok(Math.abs(face(tilted).z - face(rest).z) > 1e-6, "tilt moves the face");
  const rolled = readPartProducts(compiler, part, { roll: 60 });
  assert.ok(Math.abs(face(rolled).y - face(rest).y) > 1e-6, "roll moves the face");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeMop.part({ length: -1 }));
  assert.ok(faulty.errors.length > 0, "negative length reports a finding");
});

test("mop forwards grip sites from a supplied handle slot", () => {
  const custom = AutoMovieArchetypeMop.part({
    handle: {
      type: "leaf",
      element: { shape: { type: "box", width: 0.025, height: 1.3, depth: 0.025 }, material: "wood", weight: { type: "measured", kg: 0.3 } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
      sites: {
        grip: { frame: { xyz: [0, 0.6, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
        upperGrip: { frame: { xyz: [0, 1.0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
        lowerGrip: { frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    },
  });
  assert.equal(custom.sites?.grip?.use, "shaft");
  assert.equal(custom.sites?.upperGrip?.use, "shaft");
  assert.equal(custom.sites?.lowerGrip?.use, "shaft");
});
