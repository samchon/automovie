import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function compile(build?: AutoMovieArchetypeLungeWhip.IParams["build"]) {
  return compiler.model.compile(AutoMovieArchetypeLungeWhip.create({
    build,
  }));
}
const build = (own?: AutoMovieArchetypeLungeWhip.IParams["build"]) => requireArchetypeFixture(compile(own));

/** How far the whole whip reaches along its shaft with its folds at one angle. */
function reach(whip: ReturnType<typeof build>, angle: number) {
  const reader = requireArchetypeFixture(compiler.model.prepare(whip, { tables: ["extent"], sites: [] }));
  const { min, max } = requireArchetypeFixture(reader.read({
    type: "extent", parts: null, along: { x: 0, y: 1, z: 0 },
    state: { lash: [angle], lashEnd: [angle], popper: [angle] },
  }));
  return [min, max] as const;
}

describe("a lunge whip", (): void => {
  const whip = build();
  const reader = requireArchetypeFixture(
    compiler.model.prepare(whip, { tables: ["extent", "direction"], sites: ["grip"] }),
  );
  function span(part: string, axis: "x" | "y" | "z") {
    const { min, max } = requireArchetypeFixture(reader.read({
      type: "extent", state: {}, parts: [part], along: { x: 0, y: 0, z: 0, [axis]: 1 },
    }));
    return [min, max] as const;
  }
  const axis = (axis: "x" | "y") => requireArchetypeFixture(
    reader.read({ type: "direction", state: {}, from: { site: "grip", axis } }),
  ).unit;

  test("grips the handle's surface at its middle, the line up the shaft and the hand in front", (): void => {
    const grip = whip.model.affordances.find(({ id }) => id === "grip")!;
    const [low, high] = span("handle", "y");
    const front: number = span("handle", "z")[1];
    assert.ok(Math.abs(low) <= 1e-12, `butt at ${low}`);
    assert.ok(Math.abs(grip.frame.translation.x) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.y - high / 2) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.z - front) <= 1e-12);
    assert.ok(
      Math.abs(axis("x").y - 1) <= 1e-12,
    );
    assert.ok(
      Math.abs(axis("y").z + 1) <= 1e-12,
    );
  });

  test("builds the handle and stock as one upright shaft", (): void => {
    assert.ok(Math.abs(span("stock", "y")[0] - span("handle", "y")[1]) <= 1e-12);
  });

  test("keeps its lash gathered beside the stock and runs it straight on when its folds open", (): void => {
    const { shaft, lash, popper } = AutoMovieArchetypeLungeWhip.BUILD;
    const near = (actual: number, expected: number) =>
      assert.ok(Math.abs(actual - expected) <= 1e-6, `${actual} is not ${expected}`);
    near(reach(whip, 0)[1], shaft);
    near(reach(whip, 0)[0], 0);
    near(reach(whip, 180)[1], shaft + lash + popper);
    // Gathered, no run of the lash comes into the stock or into the hand.
    const stock = span("stock", "z")[0];
    for (const id of ["lash", "lashEnd", "popper"]) {
      assert.ok(span(id, "z")[1] <= stock + 1e-9, id);
      assert.ok(span(id, "y")[0] >= AutoMovieArchetypeLungeWhip.BUILD.handle, id);
    }
  });

  test("takes the author's own lengths and reports a shaft no longer than its handle", (): void => {
    const own = build({ shaft: 1.2, lash: 0.9, popper: 0.2, handle: 0.25, mass: 0.18 });
    assert.ok(Math.abs(reach(own, 180)[1] - 2.3) <= 1e-6);
    assert.ok(Math.abs(own.model.properties!.mass - 0.18) <= 1e-9);
    for (const [field, sizes] of [
      ["shaft", { shaft: 0.3, handle: 0.3 }], ["lash", { lash: 0 }], ["popper", { popper: -1 }],
    ] as const) {
      const faulty = compile(sizes);
      const faults = requireDrawnFaults(faulty, field);
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
    }
  });

  test("builds the same whip every time", (): void => {
    const again = build();
    assert.deepEqual(again.model.parts, whip.model.parts);
    assert.deepEqual(again.model.affordances, whip.model.affordances);
  });

  test("turns the lash into a limp cord held at the tip only when matter is stated", (): void => {
    const stiffYields = requireArchetypeFixture(
      compiler.model.product(whip, { type: "yields" }),
    );
    assert.deepEqual(stiffYields, {});
    const matter = {
      stretch: null,
      bend: 0.002,
      twist: 0.001,
      damping: 0.5,
      source: "Authored for this test.",
    } as const;
    const limpDeclaration = AutoMovieArchetypeLungeWhip.create({ matter });
    assert.deepEqual(limpDeclaration.joints, []);
    const limp = requireArchetypeFixture(compiler.model.compile(limpDeclaration));
    const limpYields = requireArchetypeFixture(
      compiler.model.product(limp, { type: "yields" }),
    );
    assert.ok(Object.keys(limpYields).length > 0);
    assert.deepEqual(
      [...new Set(Object.values(limpYields).flatMap((give) => ("held" in give ? give.held : [])))],
      ["tip"],
    );
  });
});
