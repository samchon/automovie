import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("AutoMovieArchetypeRoundabout", (): void => {
  for (const radius of [0.8, 1.5]) {
    const part = AutoMovieArchetypeRoundabout.part({ radius });

    test(`spins the roundabout's platform and carries every grab bar with it (radius ${radius})`, (): void => {
      const barReach = radius - AutoMovieArchetypeRoundabout.REFERENCE.inboard;
      readPart(part, (roundabout) => {
        assert.ok(Math.abs(roundabout.weigh().mass - AutoMovieArchetypeRoundabout.REFERENCE.mass) <= 1e-6);
        roundabout.stands("platform", [0, 0.2, 0], [0, 1, 0]);
        roundabout.stands("bar0", [0, 0.9, barReach]);
        roundabout.shifts("bar0", { disc: 90 }, [barReach, 0, -barReach]);
        for (const k of [0, 1, 2, 3]) {
          const at = roundabout.port(`bar${k}`).at;
          const turn = (k * Math.PI) / 2;
          const out = Math.hypot(at[0], at[2]);
          assert.ok(Math.abs(out - barReach) <= 1e-6, `bar${k} reach`);
          assert.ok(Math.abs(at[0] - out * Math.sin(turn)) <= 1e-6, `bar${k} x`);
          assert.ok(Math.abs(at[2] - out * Math.cos(turn)) <= 1e-6, `bar${k} z`);
        }
      });
    });
  }

  test("binds symbolic radius from its enclosing draw", (): void => {
    const numeric = readPartProducts(compiler, AutoMovieArchetypeRoundabout.part({ radius: 1.2 }));
    const symbolic = readPartProducts(compiler, AutoMovieArchetypePart.use(
      AutoMovieArchetypeRoundabout.part({ radius: { dimension: "outer" } }),
      { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.2 } } },
    ));
    assert.deepEqual(numeric.errors, []);
    assert.deepEqual(symbolic.errors, []);
    for (const axis of ["x", "y", "z"] as const) {
      assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) <= 1e-9, axis);
    }
  });

  test("reports an invalid bar count while keeping the platform intact", (): void => {
    const product = readPartProducts(compiler, AutoMovieArchetypeRoundabout.part({ bars: 0 }));
    assert.ok(product.errors.length > 0, "compiler finding");
    assert.ok(product.sites?.some(({ id }) => id === "platform"), "platform site remains");
  });
});
