import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieHumanJointName, IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { humanBoneObservations } from "./humanBoneObservations";
import { humanBranches } from "./humanBranches";
import { humanStandingPositions } from "./humanStandingPositions";

/** Synthetic straight chains with binary-exact lengths, independent of any surface. */
function chain(): IAutoMovieHumanInput.IBone[] {
  const rows: IAutoMovieHumanInput.IBone[] = [];
  const continued = new Set<AutoMovieHumanJointName>();
  humanBranches((_region, side, _parent, groups, end) => {
    if (end) continued.add(end);
    for (const [slot, group] of groups.entries()) {
      const joint = group.find((id) => !/Scapula$|Subtalar$/.test(id))!;
      rows.push({
        joint, source: "synthetic chain", direction: { x: 0, y: 2, z: 0 }, length: 0.125,
        ...(!slot ? { transverse: { x: 1, y: 0, z: 0 } } : {}),
        ...(!slot && !continued.has(joint) ? {
          offset: { x: side === "left" ? 0.25 : side === "right" ? -0.25 : 0, y: 0, z: 0 },
        } : {}),
      });
    }
  });
  return rows;
}

test("each skin preparation infers measurements and reads both measured postures again", () => {
  const stages: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "service" || type === "reuse" || type === "execute")
        if (["human.anthropometry", "human.admittedParameters", "human.boneObservations",
          "human.skeleton", "human.rigPlacement", "human.parameterRig"].includes(name))
          stages.push(type + " " + name);
    },
  });
  const T = chain();
  const input = {
    type: "skin", id: "measured", detail: "draw",
    human: {
      type: "human", id: "chains", bones: { T, bind: T },
      parameters: { body: { anatomy: { sex: "female", stature: 1690 } } },
    },
  } as const;
  try {
    for (const skin of [input, structuredClone(input)]) {
      stages.length = 0;
      const prepared = compiler.model.product(skin, { type: "skinPreparation" });
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      assert.ok(prepared.value.bind?.length);
      assert.deepEqual(stages, [
        "service human.anthropometry", "service human.admittedParameters",
        "service human.boneObservations", "service human.boneObservations", "service human.skeleton",
      ]);
    }
  } finally {
    compiler.close();
  }
});

test("a bare skeleton serves anatomical requests without surface work", () => {
  const executed: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe: (event) => { if (event.type === "execute") executed.push(event.name); },
  });
  const T = chain();
  const human = {
    type: "human", id: "chains", bones: { T },
  } satisfies IAutoMovieHumanInput;
  const subject = { target: "human", id: human.id } as const;
  try {
    const added = compiler.add(human);
    if (!added.success) assert.fail(JSON.stringify(added.errors));
    const read = () => {
      const result = compiler.model.product(subject, { type: "skeleton" });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return humanStandingPositions(result.value).centres;
    };
    const first = read();
    assert.equal(first.get("leftHand")!.y, 0.625);
    assert.deepEqual(first.get("leftUpperArm"), first.get("leftScapula"));
    assert.deepEqual(first.get("rightFoot"), first.get("rightSubtalar"));
    const length = compiler.model.product(subject, { type: "bodyMeasure", name: "upperArm" });
    if (!length.success) assert.fail(JSON.stringify(length.errors));
    assert.equal(length.value, 0.125);
    assert.deepEqual(executed.filter((name) => name === "human.skeleton" || name === "human.boneObservations"),
      ["human.boneObservations", "human.skeleton"]);
    assert.ok(!executed.some((name) => /parameterRig|anthropometry|skin|polygon|rings/i.test(name)));
    executed.length = 0;
    assert.ok(compiler.update({ ...human, bones: {
      T, sections: { hips: { radius: 0.02, section: { breadth: 0.04, depth: 0.03 } } },
      bind: T.map((row) => ({ ...row, length: 0.25 })),
    } }).success);
    assert.deepEqual(read(), first);
    assert.deepEqual(executed.filter((name) => name.startsWith("human.")), []);
    assert.ok(compiler.update({ ...human, bones: {
      T: T.map((row) => row.joint === "leftUpperArm" ? { ...row, length: 0.25 } : row),
    } }).success);
    const next = read();
    for (const joint of ["leftLowerArm", "leftHand", "leftIndexDistal", "leftMiddleDistal"] as const)
      assert.equal(next.get(joint)!.y, first.get(joint)!.y + 0.125);
    assert.deepEqual(first.get("rightHand"), next.get("rightHand"));
    assert.equal(executed.filter((name) => name === "human.skeleton").length, 1);
    assert.ok(!compiler.model.product(subject, { type: "anthropometry" }).success);
    assert.ok(!compiler.model.product(subject, { type: "measure" }).success);
    assert.ok(!compiler.model.product(subject, { type: "bodyMeasure", name: "headRadius" }).success);
    assert.ok(!compiler.model.product(subject, { type: "site", site: "sternum" }).success);
    assert.ok(!compiler.model.product(subject, { type: "polygonModules" }).success);
    const skin = compiler.model.product({
      type: "skin", id: "skin", human, detail: "draw",
    }, { type: "skinPreparation" });
    assert.ok(!skin.success && skin.errors.some((error) => error.segments.includes("parameters")));
  } finally {
    compiler.close();
  }
});

test("bone readings distinguish direction, length and endpoint arithmetic in metres", () => {
  const rows = chain();
  const root = rows[0]!;
  for (const [edit, field, reason] of [
    [{ length: -1 }, "length", "Invalid bone length."],
    [{ direction: { x: 0, y: 0, z: 0 } }, "direction", "Missing or degenerate bone direction."],
    [{
      offset: { x: 0, y: Number.MAX_VALUE, z: 0 }, length: Number.MAX_VALUE,
    }, "length", "The endpoint overflows or coincides with its origin."],
    [{
      offset: { x: 0, y: 1, z: 0 }, length: Number.MIN_VALUE,
    }, "length", "The endpoint overflows or coincides with its origin."],
  ] as const) {
    const result = humanBoneObservations([{ ...root, ...edit }, ...rows.slice(1)], "T");
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["bones", "T", 0, field]);
    assert.equal(result.errors[0]!.reason, reason);
  }
});

test("directed paths reject ambiguous, degenerate and incomplete input", () => {
  const T = chain();
  for (const rows of [
    T.slice(1), [...T, T[0]!], [{ ...T[0]!, length: 0 }, ...T.slice(1)],
    [{ ...T[0]!, transverse: T[0]!.direction }, ...T.slice(1)],
    [T[0]!, { ...T[1]!, offset: T[0]!.offset }, ...T.slice(2)],
  ]) assert.ok(!humanBoneObservations(rows, "T").success);
});

test("an ankle-relative heel follows the leg through a length edit", () => {
  const compiler = new AutoMovieCompiler();
  const heel = { x: 0, y: -0.0625, z: -0.125 };
  const foot = {
    heel, heelMiddle: heel, ballMiddle: { ...heel, z: 0.125 }, heelBreadth: 0.1, ballBreadth: 0.1,
  };
  try {
    for (const length of [0.125, 0.25]) {
      const T = chain().map((row) => row.joint === "leftUpperLeg" ? { ...row, length } : row);
      const human = {
        type: "human", id: "heel",
        bones: { T, sections: { leftFoot: { foot } } },
      } satisfies IAutoMovieHumanInput;
      const result = compiler.model.product(human, { type: "site", site: "heelLeft" });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.deepEqual(result.value.point, heel);
      const rig = compiler.model.product(human, { type: "skeleton" });
      if (!rig.success) assert.fail(JSON.stringify(rig.errors));
      assert.equal(humanStandingPositions(rig.value).centres.get("leftFoot")!.y, length + 0.125);
    }
  } finally {
    compiler.close();
  }
});
