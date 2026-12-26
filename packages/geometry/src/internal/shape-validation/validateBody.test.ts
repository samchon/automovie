import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBody } from "@automovie/interface";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

import { validateBody } from "./validateBody";

/** A range sink that records each fault as [kind, path, value]. */
function sink(): { items: unknown[][]; push: (...args: unknown[]) => void; range: (path: string, value: number, min: number, max: number) => void } {
  const items: unknown[][] = [];
  return {
    items,
    push: (kind: unknown, path: unknown, _: unknown, value: unknown): void => void items.push([kind, path, value]),
    range: (path: string, value: number, min: number, max: number): void => {
      if (!(value >= min && value <= max)) items.push(["range", path, value]);
    },
  };
}

function check(body: object): unknown[][] {
  const out = sink();
  validateBody(body as IAutoMovieBody, "$b", out as unknown as IViolationAppendRangeSink);
  return out.items;
}

describe("validateBody", (): void => {
  test("a positive mass alone is valid", (): void => {
    assert.deepEqual(check({ mass: 1 }), []);
  });

  test("a mass of zero or less is a range fault", (): void => {
    assert.deepEqual(check({ mass: 0 }), [["range", "$b.mass", 0]]);
  });

  test("kinetic friction needs a static friction no smaller than itself", (): void => {
    assert.deepEqual(check({ mass: 1, kineticFriction: 0.3 }), [["type", "$b.friction", undefined]]);
    assert.deepEqual(check({ mass: 1, friction: 0.2, kineticFriction: 0.3 }), [["range", "$b.kineticFriction", 0.3]]);
    assert.deepEqual(check({ mass: 1, friction: 0.3, kineticFriction: 0.3 }), []);
  });

  test("friction has no upper bound, and none is below zero", (): void => {
    // Coulomb's law bounds the force by the coefficient, not the coefficient.
    for (const friction of [0, 1.2, 4]) assert.deepEqual(check({ mass: 1, friction, kineticFriction: friction }), []);
    assert.deepEqual(check({ mass: 1, friction: -0.1 }), [["range", "$b.friction", -0.1]]);
  });

  test("unit-interval coefficients are range-checked by path", (): void => {
    const body = { mass: 1, restitution: -1, contact: { rolling: 1.5, passLoss: 2, glance: 91 } };
    assert.deepEqual(check(body).map((item) => item[1]), [
      "$b.restitution",
      "$b.contact.rolling",
      "$b.contact.passLoss",
      "$b.contact.glance",
    ]);
  });

  test("drag, embed and fracture have their own bounds", (): void => {
    const items = check({ mass: 1, drag: { coefficient: 0, area: -1 }, contact: { embed: -0.1, fracture: 0 } });
    assert.deepEqual(items, [
      ["range", "$b.drag.coefficient", 0],
      ["range", "$b.drag.area", -1],
      ["range", "$b.contact.embed", -0.1],
      ["range", "$b.contact.fracture", 0],
    ]);
    // Zero embed is a depth.
    assert.deepEqual(check({ mass: 1, contact: { embed: 0 } }), []);
  });
});
