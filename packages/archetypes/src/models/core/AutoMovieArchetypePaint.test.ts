import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHarp } from "../music/AutoMovieArchetypeHarp";
import { AutoMovieArchetypePaint } from "./AutoMovieArchetypePaint";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const harp = AutoMovieArchetypeHarp.create({
  location: { file: "src/models/core/AutoMovieArchetypePaint.test.ts", line: 13, column: 14 },
  ...AutoMovieArchetypeHarp.REFERENCE,
});

describe("AutoMovieArchetypePaint", (): void => {
  test("paints the parts named and leaves the rest and the weight as they were", (): void => {
    const painted = AutoMovieArchetypePaint.apply(harp, {
      pillar: "#102030",
      foot: { color: "#405060", roughness: 0.2 },
    });
    assert.ok(painted.success);
    const part = (id: string) => painted.value.parts.find((one) => one.id === id)!;
    assert.equal(part("pillar").color, "#102030");
    assert.equal(part("foot").color, "#405060");
    assert.equal(part("foot").roughness, 0.2);
    assert.deepEqual(
      part("neck"),
      harp.parts.find(({ id }) => id === "neck"),
    );
    assert.equal(
      requireArchetypeFixture(compiler.model.compile(painted.value)).model.properties!.mass,
      requireArchetypeFixture(compiler.model.compile(harp)).model.properties!.mass,
    );
  });

  test("reports every part the model does not have and still paints the others", (): void => {
    const painted = AutoMovieArchetypePaint.apply(harp, {
      pillar: "#102030",
      wing: "#ffffff",
      tail: "#ffffff",
    });
    assert.ok(!painted.success);
    assert.deepEqual(
      painted.errors.map(({ value }) => value),
      ["wing", "tail"],
    );
    assert.equal(painted.value.parts.find(({ id }) => id === "pillar")!.color, "#102030");
  });
});
