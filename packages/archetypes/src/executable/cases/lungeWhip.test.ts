import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equine/AutoMovieArchetypeLungeWhip";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function build() {
  return requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeLungeWhip.create({
    location: { file: "src/executable/cases/lungeWhip.test.ts", line: 12, column: 56 },
  })));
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
    assert.equal(grip.kind, "handle");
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

  test("builds the same whip every time", (): void => {
    const again = build();
    assert.deepEqual(again.model.parts, whip.model.parts);
    assert.deepEqual(again.model.affordances, whip.model.affordances);
  });
});
