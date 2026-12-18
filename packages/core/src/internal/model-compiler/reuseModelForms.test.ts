import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreModelCompiler } from "../../model/AutoMovieCoreModelCompiler";
import { compileModelDeclaration } from "./compileModelDeclaration";
import { ModelFormCache } from "./ModelFormCache";
import { sharedModelForms } from "./sharedModelForms";

describe("model form reuse", () => {
  test("the public compile holds forms behind it", () => {
    sharedModelForms.clear();
    const first = AutoMovieCoreModelCompiler.compile(boxes(0.4));
    assert.equal(first.success, true);
    const entries: number = sharedModelForms.size;
    assert.ok(entries > 0);
    const second = AutoMovieCoreModelCompiler.compile(boxes(0.4));
    assert.equal(second.success, true);
    assert.equal(sharedModelForms.size, entries);
    assert.deepEqual(
      second.success ? second.value : null,
      first.success ? first.value : null,
    );
    sharedModelForms.clear();
  });

  test("after one dimension changes, only a changed independent shape is formed", () => {
    const forms = new ModelFormCache();
    const first = compile(boxes(0.4), forms);
    assert.equal(forms.size, 2);
    const repeated = compile(boxes(0.4), forms);
    assert.equal(forms.size, 2);
    assert.deepEqual(repeated, first);
    assert.notEqual(repeated.parts[0]!.geometry, first.parts[0]!.geometry);

    const reused = compile(boxes(0.5), forms);
    assert.equal(forms.size, 3);
    assert.deepEqual(reused, compile(boxes(0.5), new ModelFormCache()));
  });

  test("a laid strut keeps its unchanged resolved form", () => {
    const forms = new ModelFormCache();
    compile(struts(1, 1), forms);
    assert.equal(forms.size, 1);
    compile(struts(1, 1), forms);
    assert.equal(forms.size, 1);

    const reused = compile(struts(1, 0.8), forms);
    assert.equal(forms.size, 2);
    assert.deepEqual(reused, compile(struts(1, 0.8), new ModelFormCache()));
  });

  test("a skin follows the resolved points of the part it covers", () => {
    const forms = new ModelFormCache();
    compile(coat(0.4), forms);
    assert.equal(forms.size, 3);
    compile(coat(0.4), forms);
    assert.equal(forms.size, 3);

    const reused = compile(coat(0.5), forms);
    assert.equal(forms.size, 5);
    assert.deepEqual(reused, compile(coat(0.5), new ModelFormCache()));
  });

  test("a line moved without a change of length keeps its form", () => {
    const forms = new ModelFormCache();
    compile(hungLine(0.4), forms);
    assert.equal(forms.size, 2);

    const reused = compile(hungLine(0.5), forms);
    assert.equal(forms.size, 3);
    assert.deepEqual(reused, compile(hungLine(0.5), new ModelFormCache()));
  });

  test("behavior-affecting shape booleans split cached forms", () => {
    const forms = new ModelFormCache();
    const cylinder = compile(roundStrut(false), forms);
    assert.equal(forms.size, 1);
    const capsule = compile(roundStrut(true), forms);
    assert.equal(forms.size, 2);
    assert.notDeepEqual(cylinder, capsule);
    assert.deepEqual(compile(roundStrut(true), forms), capsule);
    assert.equal(forms.size, 2);
  });
});

function compile(
  declaration: IAutoMovieModelDeclaration,
  forms: ModelFormCache,
): IAutoMovieCompiledModel {
  const result = compileModelDeclaration(declaration, forms);
  if (!result.success) assert.fail(JSON.stringify(result.errors, null, 2));
  return result.value.model;
}

function boxes(width: number): IAutoMovieModelDeclaration {
  return {
    name: "pair",
    dimensions: {
      family: "pair",
      values: { width },
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "fixed",
        shape: { type: "box", width: 0.2, height: 0.3, depth: 0.4 },
      },
      {
        id: "edited",
        shape: { type: "box", width, height: 0.3, depth: 0.4 },
      },
    ],
    physics: null,
  };
}

function coat(width: number): IAutoMovieModelDeclaration {
  return {
    name: "coat",
    dimensions: {
      family: "coat",
      values: { width },
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "block",
        shape: { type: "box", width, height: 1, depth: 0.4 },
      },
      {
        id: "bone",
        shape: {
          type: "strut",
          radius: 0.01,
          from: { part: "block", align: { y: "min" } },
          to: { part: "block", align: { y: "max" } },
        },
      },
      {
        id: "coat",
        shape: {
          type: "skin",
          tubes: [{ type: "cover", parts: ["block"], bones: ["bone"] }],
        },
      },
    ],
    physics: null,
  };
}

function hungLine(depth: number): IAutoMovieModelDeclaration {
  return {
    name: "line",
    dimensions: {
      family: "line",
      values: { depth },
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "frame",
        shape: { type: "box", width: 0.2, height: 1, depth },
      },
    ],
    lines: [
      {
        id: "cord",
        radius: 0.01,
        from: { part: "frame", align: { y: "min", z: "max" } },
        to: { part: "frame", align: { y: "max", z: "max" } },
      },
    ],
    physics: null,
  };
}

function struts(first: number, second: number): IAutoMovieModelDeclaration {
  const shape = (height: number): IAutoMovieModelShapeStrut => ({
    type: "strut",
    radius: 0.02,
    from: { part: null },
    to: { part: null, offset: { y: height } },
  });
  return {
    name: "struts",
    dimensions: {
      family: "struts",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      { id: "first", shape: shape(first) },
      { id: "second", shape: shape(second) },
    ],
    physics: null,
  };
}

function roundStrut(round: boolean): IAutoMovieModelDeclaration {
  return {
    name: "bar",
    dimensions: {
      family: "bar",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: 0.02,
          from: { part: null },
          to: { part: null, offset: { y: 1 } },
          round,
        },
      },
    ],
    physics: null,
  };
}
