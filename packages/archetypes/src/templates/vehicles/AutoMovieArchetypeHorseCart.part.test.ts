import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeHorseCart } from "./AutoMovieArchetypeHorseCart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("HorseCart declares seat, footboard, harness traces, line grips and rolling wheels", () => {
  const product = read(AutoMovieArchetypeHorseCart.part());
  for (const id of ["seat", "footboard", "coupling", "leftTrace", "rightTrace", "leftLineGrip", "rightLineGrip"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["leftSpin", "rightSpin"]) {
    assert.ok(product.controls !== null && Object.hasOwn(product.controls, id), `control ${id}`);
    assert.equal(product.controls?.[id], 0, `control ${id} at rest`);
    assert.ok(product.ports?.[`${id}Mark`], `${id}Mark`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("HorseCart supports dennettGig model preset", () => {
  const product = read(AutoMovieArchetypeHorseCart.part({ model: "dennettGig" }));
  assert.ok(product.sites?.some((site) => site.id === "seat"), "seat");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("HorseCart floor endpoints follow singleTreeAhead and floorBehind with symbolic binding", () => {
  const base = read(AutoMovieArchetypeHorseCart.part());
  const front = read(AutoMovieArchetypeHorseCart.part({ singleTreeAhead: 1.2 }));
  const rear = read(AutoMovieArchetypeHorseCart.part({ floorBehind: 0.7 }));
  assert.ok(Math.abs(front.bounds!.size.z - base.bounds!.size.z) > 1e-6, "singleTreeAhead moves front endpoint");
  assert.ok(Math.abs(rear.bounds!.size.z - base.bounds!.size.z) > 1e-6, "floorBehind moves rear endpoint");
  const numeric = read(AutoMovieArchetypeHorseCart.part({ singleTreeAhead: 1.2, floorBehind: 0.7 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeHorseCart.part({
      singleTreeAhead: { dimension: "front" },
      floorBehind: { dimension: "rear" },
    }),
    { draw: { family: "wrapper", units: { front: "m", rear: "m" }, fixed: { front: 1.2, rear: 0.7 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "floor length changes");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("HorseCart forwards faulty singleTreeAhead and spoke count to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeHorseCart.part({ singleTreeAhead: -1 })).errors.length > 0);
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeHorseCart.part({ spokes: 2 })).errors.length > 0);
});

test("chariot floorDepth changes its inside site depth and refuses a negative depth", () => {
  const base = read(AutoMovieArchetypeCart.part({ kind: "chariot" }));
  const deeper = read(AutoMovieArchetypeCart.part({ kind: "chariot", floorDepth: 0.6 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCart.part({ kind: "chariot", floorDepth: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 0.6 } } },
  ));
  const depth = (product: ReturnType<typeof read>): number => {
    const inside = product.sites?.find(({ id }) => id === "inside") as { readonly depth?: number } | undefined;
    assert.ok(inside !== undefined && inside.depth !== undefined, "inside site depth");
    return inside.depth;
  };
  assert.ok(Math.abs(depth(deeper) - depth(base)) > 1e-6, "chariot floor depth changes inside depth");
  assert.ok(Math.abs(depth(deeper) - 0.6) <= 1e-9, "chariot floor depth equals 0.6");
  assert.ok(Math.abs(depth(symbolic) - depth(deeper)) < 1e-9, "symbolic floor depth");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeCart.part({ kind: "chariot", floorDepth: -1 }));
  assert.ok(faulty.errors.length > 0, "negative floorDepth finding");
});

test("HorseCart accepts floorDepth as an out-of-domain chariot dimension without changing its floor", () => {
  const base = read(AutoMovieArchetypeHorseCart.part());
  const numeric = read(AutoMovieArchetypeHorseCart.part({ floorDepth: 1.4 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeHorseCart.part({ floorDepth: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.4 } } },
  ));
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(numeric.bounds!.size[axis] - base.bounds!.size[axis]) < 1e-9, `numeric ${axis}`);
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - base.bounds!.size[axis]) < 1e-9, `symbolic ${axis}`);
  }
  for (const product of [base, numeric, symbolic]) {
    const { min, max } = product.bounds!;
    assert.ok([min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite), "finite bounds");
  }
  const faulty = readPartProducts(compiler, AutoMovieArchetypeHorseCart.part({ floorDepth: -1 }));
  assert.deepEqual(faulty.errors, [], "negative out-of-domain floorDepth is ignored");
  const { min, max } = faulty.bounds!;
  assert.ok([min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite), "negative finite bounds");
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(faulty.bounds!.size[axis] - base.bounds!.size[axis]) < 1e-9, `negative ${axis}`);
});
