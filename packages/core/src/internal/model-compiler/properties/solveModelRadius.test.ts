import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";

const STEEL: number = 7850;
const HANDLE: number = 0.12;

function declare(
  parts: readonly IAutoMovieModelElement[],
  mass: number,
): IAutoMovieModelDeclaration {
  return {
    name: "dumbbell",
    dimensions: {
      family: "dumbbell",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts,
    physics: { mass, material: "steel" },
  };
}

function bar(
  id: string,
  x: number,
  toward: number,
  shape: Pick<IAutoMovieModelShapeStrut, "radius" | "length" | "round">,
): IAutoMovieModelElement {
  return {
    id,
    shape: {
      type: "strut",
      from: { part: null, offset: { x } },
      to: { part: null, offset: { x: toward } },
      ...shape,
    },
  };
}

/** A handle with two equal heads, 0.8 of their radius thick. */
function dumbbell(mass: number): IAutoMovieCompiledModel {
  const head: Pick<IAutoMovieModelShapeStrut, "radius" | "length"> = {
    radius: { after: ["handle"], density: STEEL, minimum: 0.016 },
    length: { radii: 0.8 },
  };
  const result = compileModelDeclaration(
    declare(
      [
        bar("handle", -HANDLE / 2, HANDLE / 2, { radius: 0.016 }),
        bar("left", HANDLE / 2, HANDLE, head),
        bar("right", -HANDLE / 2, -HANDLE, head),
      ],
      mass,
    ),
  );
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value.model;
}

function cylinder(
  model: IAutoMovieCompiledModel,
  id: string,
): { radius: number; height: number } {
  const { geometry } = model.parts.find((part) => part.id === id)!;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "cylinder");
  return geometry.shape;
}

describe("solveModelRadius", () => {
  it("sizes both heads so that the whole dumbbell weighs its mass in steel", () => {
    const model: IAutoMovieCompiledModel = dumbbell(10);
    const { radius, height } = cylinder(model, "left");
    assert.deepEqual(cylinder(model, "right"), { ...cylinder(model, "left") });
    assert.ok(nclose(height, 0.8 * radius, 1e-12));
    const volume: number =
      Math.PI * (0.016 ** 2 * HANDLE + 2 * radius ** 2 * height);
    assert.ok(nclose(volume * STEEL, 10, 1e-9));
    for (const id of ["handle", "left", "right"]) {
      const { radius: r, height: h } = cylinder(model, id);
      assert.ok(nclose(model.masses[id]!, Math.PI * r * r * h * STEEL, 1e-9));
    }
  });

  it("stands a head on its first end, whatever its length", () => {
    const model: IAutoMovieCompiledModel = dumbbell(10);
    const { height } = cylinder(model, "left");
    const { translation } = model.parts.find(({ id }) => id === "left")!
      .transform!;
    assert.ok(nclose(translation.x, HANDLE / 2 + height / 2, 1e-12));
  });

  it("never makes a head thinner than its least radius", () => {
    // The handle alone weighs 0.76 kg.
    for (const mass of [0.1, 0.8])
      assert.equal(cylinder(dumbbell(mass), "left").radius, 0.016);
  });

  it("is as thick as its own weight in hickory makes it", () => {
    const result = compileModelDeclaration(
      declare([bar("shaft", 0, 0.8, { radius: { mass: 0.6, density: 800 } })], 1),
    );
    assert.ok(result.success);
    const { radius, height } = cylinder(result.value.model, "shaft");
    assert.ok(nclose(height, 0.8, 1e-12));
    assert.ok(nclose(Math.PI * radius ** 2 * height * 800, 0.6, 1e-12));
  });

  it("weighs a bar after a head placed on that bar, and refuses two bars weighed after each other", () => {
    // The head's volume, not its place, gives the bar what it leaves.
    const head: IAutoMovieModelElement = {
      id: "head",
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
    };
    const shaft: IAutoMovieModelElement = bar("shaft", 0, 0.8, {
      radius: { after: ["head"], density: STEEL },
    });
    const result = compileModelDeclaration({
      ...declare([shaft, head], 10),
      connections: [{ parent: { part: "shaft" }, child: { part: "head" } }],
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const { radius, height } = cylinder(result.value.model, "shaft");
    assert.ok(nclose((0.001 + Math.PI * radius ** 2 * height) * STEEL, 10, 1e-9));
    // Each of two bars weighed after the other is a circle still.
    const refused = compileModelDeclaration(
      declare(
        [
          bar("a", 0, 0.4, { radius: { after: ["b"], density: STEEL } }),
          bar("b", 0.4, 0.8, { radius: { after: ["a"], density: STEEL } }),
        ],
        10,
      ),
    );
    assert.equal(refused.success, false);
    assert.deepEqual(
      refused.success ? [] : refused.errors.map(({ axis }) => axis),
      ["a > b > a"],
    );
  });

  it("refuses a weight that gives no radius, and round ends on one", () => {
    const wrong: Pick<IAutoMovieModelShapeStrut, "radius" | "round" | "length">[] =
      [
        { radius: { mass: 0, density: 800 } },
        { radius: { mass: 1, density: 0 } },
        { radius: { mass: NaN, density: 800 } },
        { radius: { mass: 1, density: 800 }, round: true },
        { radius: 0.1, length: { radii: 0 } },
      ];
    for (const shape of wrong)
      assert.equal(
        compileModelDeclaration(declare([bar("shaft", 0, 0.8, shape)], 1))
          .success,
        false,
      );
  });
});
