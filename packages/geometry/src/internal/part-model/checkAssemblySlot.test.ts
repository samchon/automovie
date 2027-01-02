import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartSlot,
  IAutoMoviePartSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { assemblePartModel } from "./assemblePartModel";
import { checkAssemblySlot } from "./checkAssemblySlot";
import { realizePartAppearance } from "./realizePartAppearance";

describe("checkAssemblySlot compiled surface kinds", () => {
  const check = (
    surface: IAutoMoviePartSurface["surface"],
    demanded: "point" | "line" | "patch",
  ): readonly { readonly kind: string; readonly segments: readonly (string | number)[] }[] => {
    const issues = new ModelIssues();
    const slot: IAutoMoviePartSlot = {
      demand: {
        sites: { edge: { surface: demanded } },
      },
    };
    checkAssemblySlot(
      {
        ports: new Map(),
        sites: new Map([["edge", { surface }]]),
        controls: new Map(),
        measureParts: () => [],
      },
      slot,
      {},
      {},
      ["root", "uses", "blade"],
      issues,
    );
    return issues.errors.map(({ kind, segments }) => ({ kind, segments }));
  };

  test("maps span and thick round surfaces to line and patch/rectangle/thin round/facing to patch", () => {
    const span: IAutoMoviePartSurface["surface"] = { type: "span", length: 0.2 };
    const ring: IAutoMoviePartSurface["surface"] = { type: "round", radius: 0.1, thickness: 0.01 };
    const disc: IAutoMoviePartSurface["surface"] = { type: "round", radius: 0.1 };
    const rect: IAutoMoviePartSurface["surface"] = { type: "rectangle", width: 0.2, depth: 0.1 };
    const point: IAutoMoviePartSurface["surface"] = { type: "point" };
    const facing: IAutoMoviePartSurface["surface"] = { type: "facing", within: 30 };

    assert.deepEqual(check(span, "line"), []);
    assert.deepEqual(check(span, "patch"), [
      { kind: "conflict", segments: ["root", "uses", "blade", "slot", "demand", "sites", "edge", "surface"] },
    ]);
    assert.deepEqual(check(ring, "line"), []);
    assert.deepEqual(check(ring, "patch"), [
      { kind: "conflict", segments: ["root", "uses", "blade", "slot", "demand", "sites", "edge", "surface"] },
    ]);
    assert.deepEqual(check(disc, "patch"), []);
    assert.deepEqual(check(rect, "patch"), []);
    assert.deepEqual(check(facing, "patch"), []);
    assert.deepEqual(check(point, "point"), []);
  });

  test("a filling at the greatest size of its slot passes up to the rounding of its place, near and far", () => {
    // A box of `width` whose middle stands `away` from the slot, against a slot of 1 m.
    const told = (width: number, away: number) => {
      const issues = new ModelIssues();
      checkAssemblySlot(
        {
          ports: new Map(),
          sites: new Map(),
          controls: new Map(),
          measureParts: () => [{
            geometry: { type: "primitive", shape: { type: "box", width, height: 0.5, depth: 0.5 } },
            transform: {
              translation: { x: away, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          }],
        },
        { demand: { maxSize: { x: 1, y: 0.5 } } },
        {},
        {},
        ["root", "uses", "blade"],
        issues,
      );
      return issues.errors.map(({ kind, segments }) => ({ kind, segments }));
    };
    const over = [{ kind: "range", segments: ["root", "uses", "blade", "slot", "demand", "maxSize", "x"] }];
    // The rounding is 1e-12 of the greatest coordinate: 5e-13 m at the slot, 1e-9 m a kilometre away.
    for (const [away, rounding] of [[0, 5e-13], [1000, 1e-9]] as const) {
      assert.deepEqual(told(1, away), []);
      assert.deepEqual(told(1 + rounding / 2, away), []);
      assert.deepEqual(told(1 + 2 * rounding, away), over);
    }
    // What the distance hides far away is told at the slot.
    assert.deepEqual(told(1 + 5e-10, 0), over);
    assert.deepEqual(told(1 + 5e-10, 1000), []);
  });

  test("realizePartAppearance suppresses empty-drawing finding only when allowEmpty is set", () => {
    const frameOnly: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "ground",
      uses: {
        ground: {
          part: {
            type: "frame",
            ports: {
              base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
            },
          },
        },
      },
      joins: {},
    };
    const assembled = assemblePartModel({ id: "frame-only", root: { part: frameOnly } });
    assert.ok(assembled.value !== null);

    const strict = realizePartAppearance(assembled.value);
    assert.equal(strict.success, false);
    assert.deepEqual(
      strict.errors.map(({ producer, kind, segments }) => [producer, kind, segments]),
      [["model.drawing", "missing", ["root"]]],
    );

    const allowed = realizePartAppearance(assembled.value, { allowEmpty: true });
    assert.equal(allowed.success, true);
  });
});

test("prior and current limits share one measurement and never borrow a shadowed quantity", () => {
  const read = (values: Record<string, number>, units: Record<string, string>, local: number) => {
    const issues = new ModelIssues();
    let measurements = 0;
    const demand = { maxSize: { x: { dimension: "width" } } };
    checkAssemblySlot(
      {
        ports: new Map(),
        sites: new Map(),
        controls: new Map(),
        measureParts: () => {
          measurements++;
          return [{
            geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 } },
            transform: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          }];
        },
      },
      { prior: [{ demand }], demand },
      values, units, ["blade"], issues, { values: { width: local }, units: { width: "m" } },
    );
    return { measurements, errors: issues.errors.map(({ kind, segments }) => [kind, segments]) };
  };
  const errors = [
    ["range", ["blade", "slot", "prior", 0, "demand", "maxSize", "x"]],
    ["range", ["blade", "slot", "demand", "maxSize", "x"]],
  ];
  assert.deepEqual(read({ width: 0.1 }, { width: "m" }, 0.3), { measurements: 1, errors });
  assert.deepEqual(read({ width: 0.3 }, { width: "m" }, 0.1), { measurements: 1, errors: [] });
  assert.deepEqual(read({}, {}, 0.1), { measurements: 1, errors });
  assert.deepEqual(read({}, {}, 0.3), { measurements: 1, errors: [] });
  assert.deepEqual(read({}, { width: "m" }, 0.3), { measurements: 0, errors });
  assert.deepEqual(read({ width: 0.3 }, { width: "kg" }, 0.3), { measurements: 0, errors });
});
