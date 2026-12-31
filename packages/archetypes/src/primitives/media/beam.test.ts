import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeBeam } from "./index";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const MATTER = {
  material: "wood",
  color: "#6b4f2a",
  roughness: 0.7,
} as const;

function beam(overrides: Partial<AutoMovieArchetypeBeam.IInput> = {}): AutoMovieArchetypeBeam.IInput {
  return {
    matter: MATTER,
    length: 0.8,
    radius: 0.015,
    tip: 0.004,
    stiffness: 1.2e10,
    density: 600,
    leaves: 0.04,
    drag: 1.1,
    damping: 0.12,
    ...overrides,
  };
}

test("beam declares a tapered solid with its wind branch", () => {
  const part = AutoMovieArchetypeBeam.part(beam());
  assert.equal(part.type, "leaf");
  assert.deepEqual(part.stems, {
    ".": {
      length: 0.8,
      radius: 0.015,
      tip: 0.004,
      stiffness: 1.2e10,
      density: 600,
      leaves: 0.04,
      drag: 1.1,
      damping: 0.12,
    },
  });
  const result = readPartProducts(compiler, part);
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds);
  assert.ok(Math.abs(result.bounds.size.y - 0.8) < 1e-6);
});

test("beam resolves symbolic dimensions and exposes its branch product", () => {
  const length: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "length" };
  const density: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "density" };
  const part = AutoMovieArchetypeBeam.part(beam({ length, density }));
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(part, {
      draw: AutoMovieArchetypeDraw.draw<"length" | "density">({
        family: "beam-symbolic",
        units: { length: "m", density: "kg/m3" },
        fixed: { length: 0.8, density: 600 },
      }),
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.ok(result.bounds);
  assert.ok(Math.abs(result.bounds.size.y - 0.8) < 1e-6);
  const product = compiler.model.product(
    { type: "reference", target: "part-model", id: "thing" },
    { type: "beams" },
  );
  if (!product.success) assert.fail("symbolic beam product must resolve");
  const beams = Object.values(product.value);
  assert.equal(beams.length, 1);
  assert.equal(beams[0]?.length, 0.8);
  assert.equal(beams[0]?.density, 600);
});

test("beam follows mirrored and rotated uses", () => {
  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "beam",
      uses: { beam: AutoMovieArchetypePart.use(AutoMovieArchetypeBeam.part(beam()), { mirror: "x" }) },
      joins: {},
      ports: { top: AutoMovieArchetypePart.ref("beam", "top") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assert.deepEqual(mirrored.ports?.top?.xyz, [0, 0.8, 0]);

  const rotated = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] },
            accepts: "both",
          },
        })),
        beam: AutoMovieArchetypePart.use(AutoMovieArchetypeBeam.part(beam())),
      },
      joins: {
        beam: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("root", "mount"),
          AutoMovieArchetypePart.ref("beam", "base"),
        ),
      },
      ports: { top: AutoMovieArchetypePart.ref("beam", "top") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  const top = rotated.ports?.top;
  assert.ok(top);
  assert.ok(Math.abs((top.xyz[0] ?? 0) + 0.8) < 1e-9);
  assert.ok(Math.abs(top.xyz[1] ?? 0) < 1e-9);
});

test("beam preserves faulty branch values for compiler findings", () => {
  const part = AutoMovieArchetypeBeam.part(beam({
    stiffness: -1,
    damping: 2,
    leaves: -0.1,
  }));
  readPartProducts(compiler, part);
  assert.equal(part.stems?.["."]?.stiffness, -1);
  assert.equal(part.stems?.["."]?.damping, 2);
  assert.equal(part.stems?.["."]?.leaves, -0.1);
  const product = compiler.model.product(
    { type: "reference", target: "part-model", id: "thing" },
    { type: "beams" },
  );
  if (product.success) assert.fail("faulty beam branch must not succeed");
  assert.ok(product.errors.some(({ kind }) => kind === "range"));
});