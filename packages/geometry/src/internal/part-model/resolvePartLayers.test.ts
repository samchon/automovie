import type { IAutoMovieModelShape, IAutoMovieModelSubstance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { resolvePartLayers } from "./resolvePartLayers";

type Layers = Parameters<typeof resolvePartLayers>[0]["layers"];

const box: IAutoMovieModelShape = { type: "box", width: 1, height: 2, depth: 3 };

const resolve = (
  layers: Layers,
  { shape = box, own, drawnOnly = false }: {
    readonly shape?: IAutoMovieModelShape;
    readonly own?: IAutoMovieModelSubstance;
    readonly drawnOnly?: boolean;
  } = {},
) => {
  const issues: ModelIssues = new ModelIssues();
  const { shape: outside, exposedSubstance, coverMasses } = resolvePartLayers({
    shape, baseSubstance: "steel", ownSubstance: own, layers, choices: {}, values: {}, units: {},
    knownFaces: new Set(["top"]), issues, layersPath: ["layers"], drawnOnly,
  });
  const told = ({ kind, segments, value }: ModelIssues["errors"][number]) => ({ kind, segments, value });
  return {
    outside, exposedSubstance, coverMasses,
    errors: issues.errors.map(told), warnings: issues.warnings.map(told),
  };
};

const cover = (substance: string) => ({ type: "cover", order: 1, thickness: 0.25, substance } as const);

test("a cover weighs by the density that its substance states, or by that of its class with a warning", (): void => {
  // Densities in kg/m³ that the substance itself states.
  for (const [id, density] of [["paper", 400], ["ice", 917], ["composite", 1550], ["hoof", 1300]] as const) {
    const { coverMasses, errors, warnings } = resolve([cover(id)]);
    assert.deepEqual(coverMasses.map((one) => one.density), [density]);
    assert.deepEqual([errors, warnings], [[], []]);
  }
  // One substance of each class, near steel, hardwood, polycarbonate, glass, concrete and rubber.
  for (const [id, density] of [
    ["steel", 7850], ["wood", 700], ["plastic", 1200], ["glass", 2500], ["concrete", 2400], ["rubber", 1150],
  ] as const) {
    const { coverMasses, errors, warnings } = resolve([cover(id)]);
    assert.deepEqual(coverMasses.map((one) => one.density), [density]);
    assert.deepEqual(errors, []);
    assert.deepEqual(warnings, [{ kind: "missing", segments: ["layers", 0, "substance"], value: id }]);
  }
});

test("the substance of the element itself gives its measured density before that of its sound", (): void => {
  const acoustic = { type: "substance", youngsModulus: 1e9, density: 800, lossFactor: 0.01, contactSeconds: 0.001 } as const;
  const density = { value: 850, source: "test" };
  for (const [own, expected] of [
    [{ id: "resin", density, acoustic }, 850],
    [{ id: "resin", acoustic }, 800],
    [{ id: "resin", density, acoustic: "plastic" }, 850],
  ] as const) {
    const { coverMasses, errors, warnings } = resolve([cover("resin")], { own });
    assert.deepEqual(coverMasses.map((one) => one.density), [expected]);
    assert.deepEqual([errors, warnings], [[], []]);
  }
});

test("covers lie on each other in their order, and a cover of unknown density still takes its room", (): void => {
  const middle: IAutoMovieModelShape = { type: "box", width: 1.5, height: 2.5, depth: 3.5 };
  const outer: IAutoMovieModelShape = { type: "box", width: 2, height: 3, depth: 4 };
  const last: IAutoMovieModelShape = { type: "box", width: 2.5, height: 3.5, depth: 4.5 };
  // Declared from the outside inward, so each mass has to keep the path of its own layer.
  const layers: Layers = [
    { ...cover("ice"), order: 3 },
    { ...cover("unheard"), order: 2 },
    { ...cover("paper"), order: 1 },
  ];
  assert.deepEqual(resolve(layers), {
    outside: last,
    exposedSubstance: "ice",
    coverMasses: [
      { inside: box, outside: middle, density: 400, path: ["layers", 2] },
      { inside: outer, outside: last, density: 917, path: ["layers", 0] },
    ],
    errors: [{ kind: "reference", segments: ["layers", 1, "substance"], value: "unheard" }],
    warnings: [],
  });
  // What is only drawn has the same outside and no weight to tell of.
  assert.deepEqual(resolve(layers, { drawnOnly: true }), {
    outside: last, exposedSubstance: "ice", coverMasses: [], errors: [], warnings: [],
  });
});

test("a covered tube keeps its declared stations, so one out of order is told at its own index", (): void => {
  // Sampling the ellipse first would put two rows before the last station.
  const shape: IAutoMovieModelShape = { type: "tube", segments: 8, stations: [
    { y: 0, outer: 0.1, ellipse: { degrees: 90, widest: "start", intervals: 3 } },
    { y: 0.1, outer: 0.05 }, { y: 0.3, outer: 0.05 }, { y: 0.2, outer: 0.05 },
  ] };
  for (const drawnOnly of [false, true]) {
    const { outside, errors } = resolve([cover("paper")], { shape, drawnOnly });
    assert.deepEqual(errors, []);
    const built = modelForms({ shape: outside, physical: !drawnOnly });
    assert.ok(!built.success && built.value);
    assert.deepEqual(built.errors.map(({ segments, value }) => ({ segments, value })),
      [{ segments: ["stations", 3, "y"], value: 0.2 }]);
  }
});

test("a cover on named faces or on a shape that it cannot grow is told and adds nothing", (): void => {
  const cone: IAutoMovieModelShape = { type: "cone", radius: 1, height: 2 };
  assert.deepEqual(resolve([cover("paper")], { shape: cone }), {
    outside: cone, exposedSubstance: "steel", coverMasses: [],
    errors: [{ kind: "unsupported", segments: ["layers", 0], value: "cone" }], warnings: [],
  });
  assert.deepEqual(resolve([{ ...cover("paper"), faces: ["top"] }]), {
    outside: box, exposedSubstance: "steel", coverMasses: [],
    errors: [{ kind: "unsupported", segments: ["layers", 0, "faces"], value: "top" }], warnings: [],
  });
});
