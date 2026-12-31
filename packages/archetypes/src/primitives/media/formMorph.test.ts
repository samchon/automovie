import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeFormMorph } from "./index";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function box(width: IAutoMovieModelDeclaration.IExpression<string>): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: 0.2, depth: 0.2 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: {
      base: { frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      tip: { frame: { xyz: [0.1, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
    },
  });
}

function enclosed(part: IAutoMoviePartLeaf): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "form",
    uses: { form: AutoMovieArchetypePart.use(part) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("form", "base"),
      tip: AutoMovieArchetypePart.ref("form", "tip"),
    },
    controls: { flex: AutoMovieArchetypePart.ref("form", "flex") },
  });
}

test("form morph applies rows to physical solid, ports and sites under one control", () => {
  const base = box(0.2);
  const part = AutoMovieArchetypeFormMorph.part({
    part: base,
    control: "flex",
    follows: { solid: true, ports: true, mass: "kept" },
    rows: [
      { at: 0 },
      {
        at: 1,
        shape: { type: "box", width: 0.4, height: 0.2, depth: 0.2 },
        ports: { tip: [0.2, 0, 0] },
      },
    ],
  });
  assert.equal(part.form?.control, "flex");
  assert.equal(part.form?.rows.length, 2);
  const rest = readPartProducts(compiler, enclosed(part));
  assert.deepEqual(rest.errors, []);
  assert.equal(rest.controls?.flex, 0);
  assertTriple(rest.ports?.tip?.xyz ?? [0, 0, 0], [0.1, 0, 0], "rest form port");
  const flexed = readPartProducts(compiler, enclosed(part), { flex: 1 });
  assert.deepEqual(flexed.errors, []);
  assert.equal(flexed.controls?.flex, 1);
  assertTriple(flexed.ports?.tip?.xyz ?? [0, 0, 0], [0.2, 0, 0], "flexed form port");
});

test("form morph resolves symbolic row shapes and port places", () => {
  const wide: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "wide" };
  const half: IAutoMovieModelDeclaration.IExpression<string> = {
    operator: "*",
    left: 0.5,
    right: wide,
  };
  const part = AutoMovieArchetypeFormMorph.part({
    part: box(0.2),
    control: "flex",
    follows: { solid: true, ports: true, mass: "volume" },
    rows: [
      { at: 0 },
      {
        at: 1,
        shape: { type: "box", width: wide, height: 0.2, depth: 0.2 },
        ports: { tip: [half, 0, 0] },
      },
    ],
  });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(enclosed(part), {
      draw: AutoMovieArchetypeDraw.draw<"wide">({
        family: "form-symbolic",
        units: { wide: "m" },
        fixed: { wide: 0.4 },
      }),
    }),
    { flex: 1 },
  );
  assert.deepEqual(result.errors, []);
  assertTriple(result.ports?.tip?.xyz ?? [0, 0, 0], [0.2, 0, 0], "symbolic form port");
});

test("form morph follows mirrored and rotated uses", () => {
  const part = AutoMovieArchetypeFormMorph.part({
    part: box(0.2),
    control: "flex",
    follows: { solid: true, ports: true, mass: "kept" },
    rows: [
      { at: 0 },
      {
        at: 1,
        shape: { type: "box", width: 0.4, height: 0.2, depth: 0.2 },
        ports: { tip: [0.2, 0, 0] },
      },
    ],
  });
  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "form",
      uses: { form: AutoMovieArchetypePart.use(part, { mirror: "x" }) },
      joins: {},
      ports: { tip: AutoMovieArchetypePart.ref("form", "tip") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports?.tip?.xyz ?? [0, 0, 0], [-0.1, 0, 0], "mirrored form port");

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
        form: AutoMovieArchetypePart.use(part),
      },
      joins: {
        form: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("root", "mount"),
          AutoMovieArchetypePart.ref("form", "base"),
        ),
      },
      ports: { tip: AutoMovieArchetypePart.ref("form", "tip") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  assertTriple(rotated.ports?.tip?.xyz ?? [0, 0, 0], [-0.1, 0.1, 0], "rotated form port");
});

test("form morph preserves an invalid row order for compiler findings", () => {
  const rows: NonNullable<IAutoMoviePartLeaf["form"]>["rows"] = [
    { at: 0 },
    { at: 0, shape: { type: "box", width: 0.4, height: 0.2, depth: 0.2 } },
  ];
  const part = AutoMovieArchetypeFormMorph.part({
    part: box(0.2),
    control: "flex",
    rows,
  });
  const result = readPartProducts(compiler, part);
  assert.ok(result.errors.some(({ path }) => path.includes("form")));
  assert.deepEqual(part.form?.rows, rows);
});