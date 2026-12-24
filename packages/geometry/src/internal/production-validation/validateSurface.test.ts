import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSurface, IAutoMovieViolationCollector } from "@automovie/interface";

import { validateSurface } from "./validateSurface";

function check(over: object): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = {
    items,
    push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]),
    range: (path: string, value: number, min: number, max: number): void => {
      if (!(value >= min && value <= max)) items.push([path, value]);
    },
  };
  const surface = {
    polygon: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 1 }],
    height: { kind: "constant", height: 0 },
    ...over,
  };
  validateSurface(surface as unknown as IAutoMovieSurface, "$s", out as unknown as IAutoMovieViolationCollector);
  return items;
}

describe("validateSurface", (): void => {
  test("an opaque colour and a nonnegative availability start are valid", (): void => {
    assert.deepEqual(check({ color: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null }, availableStart: 0 }), []);
    assert.deepEqual(check({ color: { r: 0.5, g: 0.5, b: 0.5, a: null, hex: null } }), []);
  });

  test("a translucent ground patch is refused at its alpha", (): void => {
    assert.deepEqual(check({ color: { r: 0.5, g: 0.5, b: 0.5, a: 0.5, hex: null } }), [["$s.color.a", 0.5]]);
  });

  test("a negative availability start is refused at its own field", (): void => {
    assert.deepEqual(check({ availableStart: -1 }), [["$s.availableStart", -1]]);
  });

  test("a patch that states what it bears bears something", (): void => {
    assert.deepEqual(check({ load: 500, pressure: 2_000 }), []);
    assert.deepEqual(check({ load: 0, pressure: -1 }), [["$s.load", 0], ["$s.pressure", -1]]);
  });
});
