import type { IAutoMovieCompilerQueryContext, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelDraw } from "../model-draw/IModelDraw";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { bindModel } from "./bindModel";
import { modelJoints } from "./modelJoints";
import { placeModel } from "./placeModel";

type Member = IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
type Part = IAutoMovieModelDeclaration["parts"][number];

const DRAW: IModelDraw = {
  dimensions: { rise: 0.2, half: 0.5, weight: 3 },
  provenance: { models: {}, bands: {}, figures: {}, units: { rise: "m", half: "", weight: "kg" } },
};
const rise = { dimension: "rise" };
const half = { dimension: "half" };
const weight = { dimension: "weight" };

function bind(declared: object, models: Record<string, string> = {}): { input: IModelInput; issues: ModelIssues } {
  const fields: Record<string, unknown> = { name: "thing", draw: { family: "thing" }, parts: [], ...declared };
  const member = {
    id: "thing",
    field: (name: string): unknown => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
  } as unknown as Member;
  const issues = new ModelIssues();
  const draw: IModelDraw = { ...DRAW, provenance: { ...DRAW.provenance, models } };
  const input = bindModel({} as IAutoMovieCompilerQueryContext, member, [], draw,
    (): never => assert.fail("no other model is read"), issues);
  return { input, issues };
}

test("bound travel keeps the distance word and a pitch expression after invalid steps", () => {
  const { input, issues } = bind({
    repeats: [
      ...[2, 3].map((count) => ({
        count,
        course: { type: "path", pieces: [{ radius: 0.5, turn: 360 }] },
        travels: { id: "loop" + count, by: { of: "motor" }, step: "distance", closed: true },
      })),
      ...["unknown", 0, NaN, Infinity, "distance", rise].map((step, index) => ({
        count: 2,
        course: { type: "path", pieces: [{ length: 3 }] },
        travels: { id: "run" + index, by: { of: "motor" }, step, closed: true },
      })),
    ],
  });
  const layout = placeModel(input, (): never => assert.fail("No part to place"), issues);
  const { ties } = modelJoints(layout.input, layout, [], issues);
  assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, segments]), [
    ["range", ["repeats", 0, "travels"]],
    ["range", ["repeats", 1, "travels"]],
    ["range", ["repeats", 2, "travels"]],
    ["range", ["repeats", 3, "travels"]],
    ["range", ["repeats", 4, "travels"]],
    ["range", ["repeats", 5, "travels"]],
  ]);
  assert.deepEqual(ties.filter((tie) => tie.type === "table").map(
    ({ rows }) => rows.map(({ leader }) => leader),
  ), [[0, 3, 6], [0, 3, 6], [0, 0.2, 0.4], [0, 0.2, 0.4]]);
});

function refusal(declared: object): { at: string; reason: string } {
  const { errors } = bind(declared).issues;
  assert.equal(errors.length, 1);
  return { at: errors[0]!.segments.join("."), reason: errors[0]!.reason };
}

const bar = (shape: object): { parts: Part[] } => ({
  parts: [{ id: "bar", shape: { type: "bar", length: 1, width: rise, depth: rise, ...shape } } as Part],
});

/**
 * 1. An expression takes its number where its unit is the field's own.
 * 2. A field whose name says nothing about its unit, such as `taper` or `gap`,
 *    is checked like a width.
 */
test("shares nearer misses and exact lookups while keeping each absent quantity's path", (): void => {
  for (const count of [2, 40])
    for (const exact of [false, true])
      for (const present of [false, true]) {
        const fields: Record<string, unknown> = {
          name: "row", draw: { family: "row" },
          parts: Array.from({ length: count }, (_, i) => ({
            id: "p" + i,
            shape: {
              type: "sphere",
              radius: {
                dimension: "rise",
                model: { type: "reference", target: "model", id: "size", ...(exact && { scope: [] }) },
              },
            },
          })),
        };
        const member = {
          id: "row",
          field: (name: string): unknown => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
        } as unknown as Member;
        const calls: number[] = [];
        const context = {
          member(type: string, id: string, scope: readonly unknown[]) {
            assert.equal(type, "model");
            assert.equal(id, "size");
            calls.push(scope.length);
            return present && !scope.length ? member : undefined;
          },
        } as unknown as IAutoMovieCompilerQueryContext;
        const issues = new ModelIssues();
        const input = bindModel(context, member,
          [{ type: "model", id: "outside" }, { type: "part", id: "inside" }],
          DRAW, () => DRAW, issues);
        assert.deepEqual(calls, exact ? [0] : [3, 2, 1, 0]);
        assert.equal(input.parts.length, present ? count : 0);
        assert.deepEqual(issues.errors.map(({ segments }) => segments),
          present ? [] : Array.from({ length: count }, (_, i) => ["parts", i, "shape", "radius"]));
      }
});

test("checks an expression against the unit of its field's type", (): void => {
  const { input, issues } = bind(bar({ taper: half }));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.parts[0]!.shape, { type: "bar", length: 1, width: 0.2, depth: 0.2, taper: 0.5 });
  assert.deepEqual(refusal(bar({ taper: rise })),
    { at: "parts.0.shape.taper", reason: "Expected a ratio, but was given m" });
  assert.deepEqual(refusal(bar({ width: weight })),
    { at: "parts.0.shape.width", reason: "Expected m, but was given kg" });
  const gap = { parent: { part: null }, child: { part: "bar" }, clear: { parts: ["wall"], toward: { x: 1, y: 0, z: 0 }, gap: weight } };
  assert.equal(refusal({ connections: [gap] }).at, "connections.0.clear.gap");
});

/**
 * 1. A part with a list of choices stands where all of them are drawn, whatever the model.
 * 2. An axis the draw does not have is told at its place in the list.
 * 3. Two options of one axis are told, since the part never stands.
 */
test("asks for every choice of a list", (): void => {
  const mug = { size: "large", style: "camp" };
  const lamp = { shade: "cone", foot: "tripod" };
  const chosen = (models: Record<string, string>, when: unknown): number =>
    bind({ parts: [{ id: "x", shape: { type: "sphere", radius: 1 }, when }] }, models).input.parts.length;
  const cases: readonly (readonly [Record<string, string>, unknown, number])[] = [
    [mug, [{ axis: "size", option: "large" }, { axis: "style", option: "camp" }], 1],
    [mug, [{ axis: "size", option: "small" }, { axis: "style", option: "camp" }], 0],
    [mug, { axis: "style", option: "camp" }, 1],
    [lamp, [{ axis: "shade", option: "cone" }, { axis: "foot", option: "disc" }], 0],
    [lamp, [{ axis: "foot", option: "tripod" }, { axis: "shade", option: "cone" }], 1],
    [mug, { axis: "size", option: ["small", "large"] }, 1],
    [mug, { axis: "size", option: ["small", "medium"] }, 0],
  ];
  for (const [models, when, count] of cases) assert.equal(chosen(models, when), count);
  const told = (when: unknown): (readonly (string | number)[])[] =>
    bind({ parts: [{ id: "x", shape: { type: "sphere", radius: 1 }, when }] }, lamp).issues.errors.map(({ segments }) => segments);
  assert.deepEqual(told({ axis: "size", option: "large" }), [["parts", 0, "when", "axis"]]);
  assert.deepEqual(told([{ axis: "size", option: "large" }, { axis: "shade", option: "cone" }, { axis: "style", option: "camp" }]),
    [["parts", 0, "when", 0, "axis"], ["parts", 0, "when", 2, "axis"]]);
  assert.deepEqual(told([{ axis: "foot", option: "tripod" }, { axis: "foot", option: "disc" }]), [["parts", 0, "when", 1, "option"]]);
});

/**
 * 1. A direction may be any vector, so a rise in metres over a run of one is
 *    taken.
 * 2. A literal times a ratio may be a rate, so half of 180 degrees is an angle.
 * 3. The same product with a length is no angle.
 */
test("takes a direction of any length and a rate over a ratio", (): void => {
  const at = (angle: object): object => ({ sites: [{ id: "edge", at: {
    part: "bar", station: { at: 0.5, angle }, facing: { out: { x: 0, y: rise, z: 1 } } } }] });
  const { input, issues } = bind(at({ operator: "*", left: 180, right: half }));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.sites[0]!.at,
    { part: "bar", station: { at: 0.5, angle: 90 }, facing: { out: { x: 0, y: 0.2, z: 1 } } });
  assert.deepEqual(refusal(at({ operator: "*", left: 180, right: rise })),
    { at: "sites.0.at.station.angle", reason: "Expected degrees, but was given m" });
});

/**
 * 1. The element of a pattern is read by the table of shapes, and its rule by its
 *    own.
 * 2. Both refuse a wrong unit at its place.
 */
test("reads the element and the rule of a pattern", (): void => {
  const pattern = (width: object, step: object): object => ({ parts: [{ id: "wall", shape: {
    type: "pattern", element: { type: "box", width, height: 0.1, depth: 0.1 },
    rule: { type: "lattice", step: { x: step, y: 0, z: 0 }, row: { x: 0, y: 0.1, z: 0 },
      shifts: [0, half], fill: { columns: 4, rows: 2 } } } }] });
  const { input, issues } = bind(pattern(rise, rise));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.parts[0]!.shape, {
    type: "pattern", element: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
    rule: { type: "lattice", step: { x: 0.2, y: 0, z: 0 }, row: { x: 0, y: 0.1, z: 0 },
      shifts: [0, 0.5], fill: { columns: 4, rows: 2 } } });
  assert.equal(refusal(pattern(weight, rise)).at, "parts.0.shape.element.width");
  assert.equal(refusal(pattern(rise, weight)).at, "parts.0.shape.rule.step.x");
});

/** Drawings of `count` parts that all hold one form. */
const drawn = (count: number, form: object): object =>
  ({ drawings: Array.from({ length: count }, (_, i) => ({ part: `p${i}`, form })) });

test("evaluates a form that many drawings share once, whatever their number", (): void => {
  const [few, many] = [2, 40].map((count): number => {
    let reads: number = 0;
    const { input, issues } = bind(drawn(count, {
      type: "bevel",
      get width(): object {
        ++reads;
        return rise;
      },
      height: 3, depth: 0.2, inset: 0.02,
    }));
    assert.deepEqual(issues.errors, []);
    assert.deepEqual(input.drawings, Array.from({ length: count }, (_, i) =>
      ({ part: `p${i}`, form: { type: "bevel", width: 0.2, height: 3, depth: 0.2, inset: 0.02 } })));
    return reads;
  });
  assert.equal(many, few);
});

/**
 * 1. Drawings that share a form stay their own and hold one evaluated form.
 * 2. The form's fault is told at each drawing.
 * 3. One value under two fields is read by the table of each.
 * 4. Two equal elements of a list stay two, since a finding is placed by its element.
 */
test("keeps at every place what a shared value is there", (): void => {
  const { drawings } = bind(drawn(3, { type: "bevel", width: rise, height: 3, depth: 0.2, inset: 0.02 })).input;
  assert.equal(new Set(drawings).size, 3);
  assert.equal(new Set(drawings!.map(({ form }) => form)).size, 1);
  const faulty = { type: "bevel", width: 2, height: 3, depth: 0.2, inset: weight };
  assert.deepEqual(bind(drawn(2, faulty)).issues.errors.map(({ segments }) => segments.join(".")),
    ["drawings.0.form.inset", "drawings.1.form.inset"]);
  // A direction takes a ratio and an offset takes metres.
  const along = { x: half, y: 0, z: 0 };
  assert.deepEqual(refusal({ sites: [{ id: "edge", at: { part: "bar", facing: { out: along }, offset: along } }] }),
    { at: "sites.0.at.offset.x", reason: "Expected m, but was given a ratio" });
  const coupling = { id: "pair" };
  const [first, second] = bind({ rig: { couplings: [coupling, coupling] } }).input.rig!.couplings!;
  assert.notEqual(first, second);
});

/**
 * 1. A field no table names is refused at its own place.
 * 2. A shape no table names is refused.
 * 3. A nested declaration is handed on untouched, with its own expressions.
 */
test("refuses what no declaration has and leaves a nested one whole", (): void => {
  assert.deepEqual(refusal(bar({ bore: 0.1 })),
    { at: "parts.0.shape.bore", reason: "The declaration has no field bore." });
  assert.equal(refusal({ parts: [{ id: "x", shape: { type: "blob", radius: 1 } }] }).at, "parts.0.shape");
  const model = { type: "model", id: "inner", parts: [{ id: "a", shape: { type: "sphere", radius: weight } }] };
  const { input, issues } = bind({ parts: [{ id: "x", shape: { type: "assembly", model } }] });
  assert.deepEqual(issues.errors, []);
  const { shape } = input.parts[0]!;
  assert.ok(shape.type === "assembly");
  assert.equal(shape.model, model);
});
