import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";

import { AutoMovieCoreModelCompiler } from "../../model/AutoMovieCoreModelCompiler";
import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import { compileModelDeclaration } from "./compileModelDeclaration";
import { ModelFormCache } from "./ModelFormCache";
import { reuseModelForm } from "./reuseModelForm";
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
    assertClose(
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
    assertClose(repeated, first);
    assert.notEqual(repeated.parts[0]!.geometry, first.parts[0]!.geometry);

    const reused = compile(boxes(0.5), forms);
    assert.equal(forms.size, 3);
    assertClose(reused, compile(boxes(0.5), new ModelFormCache()));
  });

  test("a laid strut keeps its unchanged resolved form", () => {
    const forms = new ModelFormCache();
    compile(struts(1, 1), forms);
    assert.equal(forms.size, 1);
    compile(struts(1, 1), forms);
    assert.equal(forms.size, 1);

    const reused = compile(struts(1, 0.8), forms);
    assert.equal(forms.size, 2);
    assertClose(reused, compile(struts(1, 0.8), new ModelFormCache()));
  });

  test("a skin follows the resolved points of the part it covers", () => {
    const forms = new ModelFormCache();
    compile(coat(0.4), forms);
    assert.equal(forms.size, 3);
    compile(coat(0.4), forms);
    assert.equal(forms.size, 3);

    const reused = compile(coat(0.5), forms);
    assert.equal(forms.size, 5);
    assertClose(reused, compile(coat(0.5), new ModelFormCache()));
  });

  test("a line moved without a change of length keeps its form", () => {
    const forms = new ModelFormCache();
    compile(hungLine(0.4), forms);
    assert.equal(forms.size, 2);

    const reused = compile(hungLine(0.5), forms);
    assert.equal(forms.size, 3);
    assertClose(reused, compile(hungLine(0.5), new ModelFormCache()));
  });

  test("behavior-affecting shape booleans split cached forms", () => {
    const forms = new ModelFormCache();
    const cylinder = compile(roundStrut(false), forms);
    assert.equal(forms.size, 1);
    const capsule = compile(roundStrut(true), forms);
    assert.equal(forms.size, 2);
    assertDiffers(cylinder, capsule);
    assertClose(compile(roundStrut(true), forms), capsule);
    assert.equal(forms.size, 2);
  });

  test("reuseModelForm computes once per service and resolved input and separates boolean values", () => {
    const context: IModelContext = {
      forms: new ModelFormCache(),
    } as unknown as IModelContext;
    let computed: number = 0;
    const compute = (): IModelForm => {
      ++computed;
      return {
        solids: [],
        drawn: null,
        surface: null,
        nested: null,
      };
    };
    const strutInput: object = { shape: "strut", length: 1 };
    const first: IModelForm = reuseModelForm(
      context,
      "strut",
      strutInput,
      compute,
    );
    const repeated: IModelForm = reuseModelForm(
      context,
      "strut",
      { shape: "strut", length: 1 },
      compute,
    );
    assert.equal(repeated, first);
    assert.equal(computed, 1);

    const otherService: IModelForm = reuseModelForm(
      context,
      "line",
      strutInput,
      compute,
    );
    assert.notEqual(otherService, first);
    assert.equal(computed, 2);
    const changedLength: IModelForm = reuseModelForm(
      context,
      "strut",
      { shape: "strut", length: 2 },
      compute,
    );
    assert.notEqual(changedLength, first);
    assert.equal(computed, 3);
    const unflagged: IModelForm = reuseModelForm(
      context,
      "strut",
      { shape: "strut", length: 1, round: false },
      compute,
    );
    const flagged: IModelForm = reuseModelForm(
      context,
      "strut",
      { shape: "strut", length: 1, round: true },
      compute,
    );
    assert.notEqual(unflagged, first);
    assert.notEqual(flagged, unflagged);
    assert.equal(computed, 5);
  });
});

function assertClose(actual: unknown, expected: unknown): void {
  const mismatch: string | null = compareClose(actual, expected, "$");
  assert.equal(mismatch, null, mismatch ?? "");
}

function assertDiffers(actual: unknown, expected: unknown): void {
  const mismatch: string | null = compareClose(actual, expected, "$");
  assert.notEqual(mismatch, null, "expected the values to differ");
}

function compareClose(
  actual: unknown,
  expected: unknown,
  path: string,
): string | null {
  if (typeof expected === "number") {
    if (typeof actual !== "number") return `${path}: not a number`;
    return nclose(
      actual,
      expected,
      1e-12 * Math.max(1, Math.abs(expected)),
    )
      ? null
      : `${path}: ${actual} vs ${expected}`;
  }
  if (ArrayBuffer.isView(expected)) {
    if (!ArrayBuffer.isView(actual))
      return `${path}: expected a typed array`;
    const a: ArrayLike<number> = actual as unknown as ArrayLike<number>;
    const e: ArrayLike<number> = expected as unknown as ArrayLike<number>;
    if (a.length !== e.length)
      return `${path}: length ${a.length} vs ${e.length}`;
    for (let i: number = 0; i < e.length; ++i) {
      const mismatch: string | null = compareClose(a[i], e[i], `${path}[${i}]`);
      if (mismatch !== null) return mismatch;
    }
    return null;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) return `${path}: not an array`;
    if (actual.length !== expected.length)
      return `${path}: length ${actual.length} vs ${expected.length}`;
    for (let i: number = 0; i < expected.length; ++i) {
      const mismatch: string | null = compareClose(
        actual[i],
        expected[i],
        `${path}[${i}]`,
      );
      if (mismatch !== null) return mismatch;
    }
    return null;
  }
  if (expected !== null && typeof expected === "object") {
    if (actual === null || typeof actual !== "object")
      return `${path}: not an object`;
    const actualRecord: Record<string, unknown> = actual as Record<
      string,
      unknown
    >;
    const expectedRecord: Record<string, unknown> = expected as Record<
      string,
      unknown
    >;
    const actualKeys: string[] = Object.keys(actualRecord).sort();
    const expectedKeys: string[] = Object.keys(expectedRecord).sort();
    if (
      actualKeys.length !== expectedKeys.length ||
      actualKeys.some((key: string, i: number): boolean => key !== expectedKeys[i])
    )
      return `${path}: keys differ`;
    for (const key of expectedKeys) {
      const mismatch: string | null = compareClose(
        actualRecord[key],
        expectedRecord[key],
        `${path}.${key}`,
      );
      if (mismatch !== null) return mismatch;
    }
    return null;
  }
  return Object.is(actual, expected)
    ? null
    : `${path}: ${String(actual)} vs ${String(expected)}`;
}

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
