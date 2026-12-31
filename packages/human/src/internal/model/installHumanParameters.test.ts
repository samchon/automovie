import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

test("the admitted person keeps the stated posture, joint ranges and age", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const stated = {
    ageYears: 40,
    posture: { base: "anatomical", shoulderAbduction: 30 },
    jointRanges: [{ joint: "leftLowerArm", flexion: { min: 0, max: 90 } }],
  } satisfies Omit<IAutoMovieHumanInput.IParameters["body"], "anatomy">;
  const human = {
    type: "human", id: "stated",
    parameters: { body: { ...stated, anatomy: { sex: "female", stature: 1690 } } },
  } satisfies IAutoMovieHumanInput;
  try {
    const prepared = compiler.model.product(
      { type: "skin", id: "skin", human, detail: "draw" }, { type: "skinPreparation" },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const { anatomy, ...rest } = prepared.value.parameters.body;
    assert.equal(anatomy.stature, 1690);
    assert.deepEqual(rest, stated);
  } finally {
    compiler.close();
  }
});

test("skeleton queries reuse unchanged measurements while each skin preparation infers them anew", (): void => {
  const executions: string[] = [];
  let admissions = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    observe: (event): void => {
      if (event.type === "execute") executions.push(event.name);
      if (event.type === "service" && event.name === "human.admittedParameters") ++admissions;
    },
  });
  const count = (): number =>
    executions.filter((name) => name === "human.admittedParameters").length;
  const read = (human: IAutoMovieHumanInput) => {
    const skeleton = compiler.model.product(human, { type: "skeleton" });
    const before = admissions;
    const result = compiler.model.product(
      { type: "skin", id: "skin", human, detail: "draw" },
      { type: "skinPreparation" },
    );
    if (result.success) {
      assert.equal(admissions, before + 1);
      assert.deepEqual(result.value.skeleton, skeleton.value);
    }
    return result;
  };
  const base: Extract<IAutoMovieHumanInput, { parameters: IAutoMovieHumanInput.IParameters }> = {
    type: "human",
    id: "reuse",
    massKg: 62,
    parameters: {
      body: {
        ageYears: 30,
        anatomy: { sex: "female", stature: 1690 },
      },
      head: { circumference: 550 },
      extremities: { arms: { left: { upperArmLength: 310 }, right: { upperArmLength: 310 } } },
    },
  };
  try {
    const first = read(base);
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    assert.equal(count(), 1);

    // Repeat request and unread input changes hit the stored admission.
    const repeat = read(structuredClone(base));
    assert.ok(repeat.success);
    assert.deepEqual(repeat.value.parameters, first.value.parameters);
    assert.deepEqual(repeat.warnings, first.warnings);
    assert.equal(count(), 1);

    const unread = read({
      ...base,
      massKg: 70,
      parameters: {
        ...base.parameters,
        pigmentation: { melanin: 0.2, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "brown" },
      },
    });
    assert.ok(unread.success);
    assert.deepEqual(unread.value.parameters, first.value.parameters);
    assert.equal(count(), 1);

    // Changing each read input (`body`, `anatomy`, `head`, `extremities`) recomputes,
    // and changing back returns the exact original result from the store.
    const edits: readonly IAutoMovieHumanInput[] = [
      { ...base, parameters: { ...base.parameters, body: { ...base.parameters.body, ageYears: 45 } } },
      { ...base, parameters: { ...base.parameters, body: { ...base.parameters.body, anatomy: { sex: "female", stature: 1750 } } } },
      { ...base, parameters: { ...base.parameters, head: { circumference: 575 } } },
      { ...base, parameters: { ...base.parameters, extremities: { arms: { left: { upperArmLength: 335 }, right: { upperArmLength: 335 } } } } },
    ];
    let expected: number = 1;
    for (const edited of edits) {
      const changed = read(edited);
      if (!changed.success) assert.fail(JSON.stringify(changed.errors));
      assert.equal(count(), ++expected);
      assert.notDeepEqual(changed.value.parameters, first.value.parameters);
      const restored = read(base);
      assert.ok(restored.success);
      assert.deepEqual(restored.value.parameters, first.value.parameters);
      assert.deepEqual(restored.warnings, first.warnings);
      assert.equal(count(), expected);
    }

    // An edit that gives no result leaves the earlier stored result readable.
    const broken = read({ type: "human", id: "reuse", bones: { T: [] } });
    assert.equal(broken.success, false);
    const afterFailure = read(base);
    assert.ok(afterFailure.success);
    assert.deepEqual(afterFailure.value.parameters, first.value.parameters);
    assert.deepEqual(afterFailure.warnings, first.warnings);
    assert.equal(count(), expected);
  } finally {
    compiler.close();
  }
});
