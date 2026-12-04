import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBand as Band, AutoMovieArchetypeDrawSession as Draw } from "../index";

type Dimension = "width" | "length" | "mass" | "height";
const UNITS: Readonly<Record<Dimension, Draw.Unit>> = {
  width: "m",
  length: "m",
  mass: "kg",
  height: "m",
};
const SIZES = {
  small: { length: 0.25, mass: 1 },
  large: { length: 0.5, mass: 2 },
  tall: { length: 0.75, mass: 3 },
} as const;

describe("Archetype draws", (): void => {
  test("keep fixed bounds and finite midpoints when the endpoint sum overflows", (): void => {
    const end: number = 2 ** 1023;
    const draw: Draw<Dimension> = new Draw("beam", UNITS, undefined);
    const result = draw.dimensions({
      width: Band.metres(end, end, "fixture"),
      length: Band.metres(end, 1.5 * end, "fixture"),
    });

    assert.deepEqual(result, { width: end, length: 1.25 * end });
  });

  test("draw a seeded share over a signed interval wider than the finite range", (): void => {
    const end: number = 2 ** 1023;
    const seed: number = 503;
    const draw: Draw<Dimension> = new Draw("beam", UNITS, seed);
    const expected: number = (2 * share(seed, "beam", "length") - 1) * end;
    assert.equal(draw.dimensions({ length: Band.metres(-end, end, "fixture") }).length, expected);
  });

  test("replace the source of a derived dimension while retaining the selected catalogue entry", (): void => {
    const draw: Draw<Dimension> = new Draw("cabinet", UNITS, undefined);
    const envelope = Band.metres(1, 2, "fixture");
    draw.dimensions({ width: envelope, length: envelope });
    draw.model("size", "case", { case: { mass: 2, height: 0.4 } });
    draw.derive("width", 1.25);
    draw.derive("mass", 3);

    assert.deepEqual(draw.values, { width: 1.25, length: 1.5, mass: 3, height: 0.4 });
    assert.deepEqual(draw.provenance, {
      bands: { length: envelope },
      models: { size: "case" },
      figures: { height: "size" },
      units: UNITS,
    });
  });

  test("select a whole explicit record or default to the first available entry", (): void => {
    for (const seed of [undefined, 7]) {
      const draw: Draw<Dimension> = new Draw("cabinet", UNITS, seed);
      assert.deepEqual(draw.model("size", "tall", SIZES), {
        name: "tall",
        figures: { length: 0.75, mass: 3 },
      });
    }
    const unseeded: Draw<Dimension> = new Draw("cabinet", UNITS, undefined);
    assert.deepEqual(unseeded.model("size", undefined, SIZES), {
      name: "small",
      figures: { length: 0.25, mass: 1 },
    });
  });

  test("partition the producer and axis streams over the available entries", (): void => {
    const choices: readonly (keyof typeof SIZES)[] = ["small", "large", "tall"];
    for (const seed of [0, 3, 7, 31, 43, 503]) {
      for (const [producer, axis] of [["cabinet", "size"], ["cabinet", "finish"], ["beam", "size"]] as const) {
        const draw: Draw<Dimension> = new Draw(producer, UNITS, seed);
        const expected = choices[Math.floor(share(seed, producer, axis) * 3)]!;
        const selection = { name: expected, figures: SIZES[expected] };
        assert.deepEqual(draw.model(axis, undefined, SIZES), selection);
        assert.deepEqual(new Draw(producer, UNITS, seed).model(axis, undefined, SIZES), selection);
      }
    }
  });

  test("draw a dependent selection only from the entries it was given", (): void => {
    const choices: readonly ("short" | "medium")[] = ["short", "medium"];
    const admitted = { short: { height: 0.1 }, medium: { height: 0.2 } };
    for (const seed of [0, 3, 7, 31, 43, 503]) {
      const draw: Draw<Dimension> = new Draw("cabinet", UNITS, seed);
      draw.model("size", "small", SIZES);
      const expected = choices[Math.floor(share(seed, "cabinet", "height") * 2)]!;
      assert.deepEqual(draw.model("height", undefined, admitted), {
        name: expected,
        figures: admitted[expected],
      });
    }
  });

  test("distinguish an absent catalogue from an unavailable selection", (): void => {
    const draw: Draw<Dimension> = new Draw("cabinet", UNITS, 7);
    for (const catalogue of [undefined, {}])
      assert.deepEqual(draw.model("size", undefined, catalogue), { name: undefined, figures: {} });
    assert.throws(() => draw.model("size", "small", {}), { kind: "parameter", axis: "size" });
    assert.throws(
      () => draw.model<keyof typeof SIZES | "huge">("size", "huge", SIZES),
      { kind: "parameter", axis: "size" },
    );
  });

  test("refuse a fixed dimension owned by a model and admit independent dimensions", (): void => {
    for (const requested of ["large", undefined] as const) {
      const draw: Draw<Dimension> = new Draw("cabinet", UNITS, 7, { length: 0.4 });
      assert.throws(() => draw.model("size", requested, SIZES), { kind: "parameter", axis: "length" });
    }
    const draw: Draw<Dimension> = new Draw("cabinet", UNITS, 7, { height: 0.15 });
    assert.equal(draw.model("size", "small", SIZES).name, "small");
  });
});

function share(seed: number, producer: string, axis: string): number {
  const root: string = AutoMovieEngineRandom.deriveSeed(String(seed), "archetype", producer);
  return AutoMovieEngineRandom.createRandom(AutoMovieEngineRandom.deriveSeed(root, axis)).float(0);
}
