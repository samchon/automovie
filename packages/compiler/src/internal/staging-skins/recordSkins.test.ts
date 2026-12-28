import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieHumanInput,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerGenerator } from "../../index";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { finding } from "../diagnostics/finding";
import { createDatabase } from "../records/createDatabase";
import { box } from "../test/box";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { recordSkins } from "./recordSkins";

test("solves the skins of a staged body for a declared or a local model, once until it moves otherwise", (): void => {
  const names: string[] = [];
  const compiler = new AutoMovieCompiler({ observe: (event) => { if (event.type === "execute") names.push(event.name); } });
  const asked = { staging: "barrier", body: "barrier", interval: { start: 0.5, end: 1 } } as const;
  /** How often the skins were solved and a model was prepared since the last question. */
  const count = (): readonly number[] => {
    const taken: readonly string[] = names.splice(0);
    return ["stagingCompilation.skins", "stagingCompilation.skins.model"].map((name) =>
      taken.filter((one) => one === name).length);
  };
  try {
    assert.ok(compiler.add(createBarrierStaging()).success);
    assert.ok(compiler.add(box()).success);
    // A model without a skin over its links has no track, and nothing is wrong with it.
    const first = compiler.staging.skins({ ...asked, model: "box" });
    assert.deepEqual([first.success, first.value], [true, []]);
    assert.deepEqual(count(), [1, 1]);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: { target: "model", id: "box" } }).value, []);
    count();
    assert.ok(compiler.add({ ...box(), id: "unrelated" }).success);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: "box" }), first);
    assert.deepEqual(count(), [0, 0]);
    // Another interval is solved by the same preparation, until the model itself changes.
    const later = { ...asked, interval: { start: 1, end: 1.5 }, model: "box" } as const;
    assert.deepEqual(compiler.staging.skins(later).value, []);
    assert.deepEqual(count(), [1, 0]);
    assert.ok(compiler.update(box(3)).success);
    assert.deepEqual(compiler.staging.skins(later).value, []);
    assert.deepEqual(count(), [1, 1]);
    assert.deepEqual(compiler.staging.skins({ ...asked, model: { ...box(), id: "local" } }).value, []);

    for (const request of [{ ...asked, body: "nobody", model: "box" }, { ...asked, model: "nothing" }]) {
      const missed = compiler.staging.skins(request);
      assert.ok(!missed.success);
      assert.deepEqual([missed.value, missed.errors[0]?.kind], [null, "reference"]);
    }

    // What is wrong with the motion that a staging goes on from is told by every question.
    const { motion } = compiler.staging.compile({ staging: "barrier" }).value!;
    const late = { continues: { motion, second: motion.interval.end + 1 } };
    for (const answer of [
      compiler.staging.skins({ ...asked, ...late, model: "box" }),
      compiler.staging.loads({ staging: "barrier", ...late, second: 1, side: "left" }),
    ])
      assert.ok([...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].some(({ segments }) => segments[0] === "continues"));
  } finally {
    compiler.close();
  }
});

test("preserves motion errors alongside best-available tracks and drawn errors and warnings", (): void => {
  const base: IAutoMovieStaging = createBarrierStaging();
  const flawedStaging: IAutoMovieStaging = {
    ...base,
    bodies: [...base.bodies, { id: "ghost", rig: { type: "reference", target: "rig", id: "ghost" } }],
  };
  const drawnWarning: IAutoMovieCompilerFinding = {
    ...finding("conflict", ["parts", 0], [], "seam", "Aligned seam", "Drawn scene seam warning.", "Align the seam."),
    severity: "warning",
  };
  const drawnError: IAutoMovieCompilerFinding = finding(
    "conflict",
    ["parts", 0],
    [],
    "mesh",
    "Closed mesh",
    "Drawn scene mesh error.",
    "Close the mesh.",
  );
  const setup = new AutoMovieCompiler();
  let boxScene: unknown;
  try {
    assert.ok(setup.add(box()).success);
    const compiled = setup.model.product("box", { type: "scene" });
    assert.ok(compiled.success);
    boxScene = compiled.value;
  } finally {
    setup.close();
  }
  const prop = { type: "prop", id: "warned" } as unknown as IAutoMovieHumanInput;
  const flawedProp = { type: "prop", id: "flawed" } as unknown as IAutoMovieHumanInput;
  const generator: IAutoMovieCompilerGenerator = {
    products: { prop: ["scene"] } as IAutoMovieCompilerGenerator["products"],
    install: () => () => ({
      product: ((subject: { readonly id: string } | string, { type }: { readonly type: string }) => {
        if (type !== "scene") return { success: true, value: null };
        const id: string = typeof subject === "string" ? subject : subject.id;
        return id === "flawed"
          ? { success: false, value: boxScene, errors: [drawnError], warnings: [drawnWarning] }
          : { success: true, value: boxScene, warnings: [drawnWarning] };
      }) as never,
    }),
  };
  const compiler = new AutoMovieCompiler({ generators: [generator] });
  try {
    assert.ok(compiler.add(flawedStaging).success);
    assert.ok(compiler.add(box()).success);
    assert.ok(compiler.add(prop).success);
    assert.ok(compiler.add(flawedProp).success);
    const asked = { staging: "barrier", body: "barrier", interval: { start: 0.5, end: 1 } } as const;

    // 1. A failed motion with a playable fallback keeps both the motion error and the solved tracks.
    const withMotionError = compiler.staging.skins({ ...asked, model: "box" });
    assert.equal(withMotionError.success, false);
    assert.deepEqual(withMotionError.value, []);
    assert.ok(
      !withMotionError.success &&
        withMotionError.errors.some(({ kind, segments }) => kind === "reference" && segments[0] === "bodies" && segments[1] === base.bodies.length),
    );

    // 2. A drawn scene warning is preserved alongside a clean motion's solved tracks.
    assert.ok(compiler.update(base).success);
    const withDrawnWarning = compiler.staging.skins({ ...asked, model: { target: "prop" as "model", id: "warned" } });
    assert.equal(withDrawnWarning.success, true);
    assert.deepEqual(withDrawnWarning.value, []);
    assert.ok(withDrawnWarning.warnings?.some(({ reason }) => reason === drawnWarning.reason));

    // 3. Drawn scene errors and warnings travel beside the fallback tracks.
    const withDrawnError = compiler.staging.skins({ ...asked, model: { target: "prop" as "model", id: "flawed" } });
    assert.equal(withDrawnError.success, false);
    assert.deepEqual(withDrawnError.value, []);
    assert.ok(!withDrawnError.success && withDrawnError.errors.some(({ reason }) => reason === drawnError.reason));
    assert.ok(withDrawnError.warnings?.some(({ reason }) => reason === drawnWarning.reason));
  } finally {
    compiler.close();
  }
});

test("preserves motion warnings, dressing fit findings, and combined findings on fallback or null answers", (): void => {
  const setup = new AutoMovieCompiler();
  let motion: IAutoMovieStagedMotion;
  let boxScene: NonNullable<ReturnType<IAutoMovieCompilerModel["product"]>["value"]>;
  try {
    assert.ok(setup.add(createBarrierStaging()).success);
    assert.ok(setup.add(box()).success);
    const compiledMotion = setup.staging.motion({ staging: "barrier" });
    assert.ok(compiledMotion.success);
    motion = compiledMotion.value;
    const compiledScene = setup.model.product("box", { type: "scene" });
    assert.ok(compiledScene.success);
    boxScene = compiledScene.value;
  } finally {
    setup.close();
  }

  const relative = (
    kind: AutoMovieStagingFindingKind,
    severity: "error" | "warning",
    reason: string,
  ): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> => ({
    domain: "compiler",
    producer: "test.skins",
    kind,
    severity,
    segments: ["bodies", 0],
    path: "",
    sources: [],
    iterations: [],
    value: null,
    expected: "Clean result",
    reason,
    fix: "Fix input.",
  });

  const motionError = relative("missed", "error", "Motion missed target.");
  const motionWarning = relative("undecided", "warning", "Motion round warning.");
  const sceneWarning: IAutoMovieCompilerFinding = {
    ...finding("conflict", ["parts", 0], [], null, "Clean scene", "Scene shading warning.", "Inspect scene."),
    severity: "warning",
  };
  const fitError: IAutoMovieCompilerFinding = finding(
    "conflict",
    ["garments", 0],
    [],
    null,
    "Settled fit",
    "Dressing stretch fit failed.",
    "Adjust garment ease.",
  );
  const fitWarning: IAutoMovieCompilerFinding = {
    ...finding("range", ["garments", 0], [], null, "In-range tension", "Dressing stretch fit tension warning.", "Relax tension."),
    severity: "warning",
  };
  const missingSceneError: IAutoMovieCompilerFinding = finding(
    "reference",
    ["model"],
    [],
    "gone",
    "Declared model",
    "Model scene missing.",
    "Declare the model.",
  );

  let motionAnswer: IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> = {
    success: true,
    value: motion,
    warnings: [motionWarning],
  };
  let sceneAnswer: ReturnType<IAutoMovieCompilerModel["product"]> = {
    success: true,
    value: boxScene,
    warnings: [sceneWarning],
  } as ReturnType<IAutoMovieCompilerModel["product"]>;
  let fitAnswer: ReturnType<IAutoMovieCompilerModel["product"]> = {
    success: false,
    value: null,
    errors: [fitError],
    warnings: [fitWarning],
  } as ReturnType<IAutoMovieCompilerModel["product"]>;

  const fakeModel: IAutoMovieCompilerModel = {
    product: ((_subject: unknown, { type }: { readonly type: string }) =>
      type === "fit" ? fitAnswer : sceneAnswer) as IAutoMovieCompilerModel["product"],
  } as IAutoMovieCompilerModel;
  const fakeRequest: IAutoMovieCompilerRequest = { model: fakeModel } as IAutoMovieCompilerRequest;

  const askOnce = (
    body: string,
    model: { readonly target: "dressing" | "model"; readonly id: string },
  ) => {
    const db = createDatabase();
    try {
      const solve = recordSkins(
        AutoMovieCompilerRecording.create({ registry: db }),
        () => motionAnswer,
        (target) => target === "dressing",
      );
      const bound = db.bind("", []);
      bound.setOwner(fakeRequest);
      const wrapped = bound({}, (context) => ({
        success: true,
        value: solve(context, {
          staging: { id: "barrier", scope: [], continues: null },
          body,
          model,
          interval: { start: 0.5, end: 1 },
        }),
      }));
      assert.ok(wrapped.success);
      return wrapped.value;
    } finally {
      db.close();
    }
  };

  // 1. Dressing with motion warning + scene warning + fit error & warning keeps all findings beside solved tracks.
  const dressed = askOnce("barrier", { target: "dressing", id: "outfit" });
  assert.equal(dressed.success, false);
  assert.deepEqual(dressed.value, []);
  assert.ok(!dressed.success && dressed.errors.some(({ reason }) => reason === fitError.reason));
  assert.deepEqual(
    (dressed.warnings ?? []).map(({ reason }) => reason),
    [motionWarning.reason, sceneWarning.reason, fitWarning.reason],
  );

  // 2. Null motion keeps both errors and warnings.
  motionAnswer = { success: false, value: null, errors: [motionError], warnings: [motionWarning] };
  const nullMotion = askOnce("barrier", { target: "model", id: "box" });
  assert.equal(nullMotion.success, false);
  assert.equal(nullMotion.value, null);
  assert.ok(!nullMotion.success && nullMotion.errors.some(({ reason }) => reason === motionError.reason));
  assert.ok(nullMotion.warnings?.some(({ reason }) => reason === motionWarning.reason));

  // 3. Missing body keeps upstream motion errors and warnings alongside the missing-body error.
  motionAnswer = { success: false, value: motion, errors: [motionError], warnings: [motionWarning] };
  const missingBody = askOnce("nobody", { target: "model", id: "box" });
  assert.equal(missingBody.success, false);
  assert.equal(missingBody.value, null);
  assert.ok(
    !missingBody.success &&
      missingBody.errors.some(({ reason }) => reason === motionError.reason) &&
      missingBody.errors.some(({ kind }) => kind === "reference"),
  );
  assert.ok(missingBody.warnings?.some(({ reason }) => reason === motionWarning.reason));

  // 4. Missing drawn scene keeps both motion and drawn errors and warnings with null value.
  sceneAnswer = {
    success: false,
    value: null,
    errors: [missingSceneError],
    warnings: [sceneWarning],
  } as ReturnType<IAutoMovieCompilerModel["product"]>;
  const missingScene = askOnce("barrier", { target: "model", id: "gone" });
  assert.equal(missingScene.success, false);
  assert.equal(missingScene.value, null);
  assert.ok(
    !missingScene.success &&
      missingScene.errors.some(({ reason }) => reason === motionError.reason) &&
      missingScene.errors.some(({ reason }) => reason === missingSceneError.reason),
  );
  assert.deepEqual(
    (missingScene.warnings ?? []).map(({ reason }) => reason),
    [motionWarning.reason, sceneWarning.reason],
  );
});
