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
import { createRidingBarrier } from "../test/createRidingBarrier";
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

test.each([8, 16])("staging.skins forwards selective body and horizon demand across %i independent bodies", (bodyCount): void => {
  const base = createBarrierStaging({ angle: 20, end: 4 });
  const template = base.bodies[1]!;
  assert.ok(template.rig.type === "rig");
  const templateRig = template.rig;
  const bodies = Array.from({ length: bodyCount }, (_, i) => ({
    ...template,
    id: `arm${i}`,
    rig: { ...templateRig, id: `arm-rig-${i}` },
  }));
  const staging: IAutoMovieStaging = {
    ...base,
    id: `skins-crowd-${bodyCount}`,
    end: { type: "instant", id: "end" },
    bodies,
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "mid", at: { type: "second", second: 2 } },
      { type: "instant", id: "end", at: { type: "second", second: 4 } },
      ...bodies.map(({ id }, i) => ({
        type: "base" as const,
        id: `base-${id}`,
        body: id,
        during: {
          type: "interval" as const,
          from: { type: "instant" as const, id: "start" },
          to: { type: "instant" as const, id: "end" },
        },
        pace: { type: "keyed" as const },
        keys: [
          { at: { type: "instant" as const, id: "start" }, values: [{ of: "hinge", axis: "lift", value: 0, rate: 0 }] },
          { at: { type: "instant" as const, id: "mid" }, values: [{ of: "hinge", axis: "lift", value: 10 + i, rate: 0 }] },
          { at: { type: "instant" as const, id: "end" }, values: [{ of: "hinge", axis: "lift", value: 0, rate: 0 }] },
        ],
      })),
    ],
  };

  // Capture the exact narrowed demand forwarded to `readMotion` by `recordSkins`.
  const seenDemands: (IAutoMovieStaging["id"] | unknown)[] = [];
  const db = createDatabase();
  try {
    assert.ok(db.submit("", [staging, box()]).success);
    const records = AutoMovieCompilerRecording.create({ registry: db });
    const skins = recordSkins(records, (_context, input) => {
      seenDemands.push(input.demand);
      return { success: false, value: null, errors: [] };
    });
    const session = new AutoMovieCompiler();
    try {
      assert.ok(session.replace([staging, box()]).success);
      const runs: string[] = [];
      using observed = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" || type === "service") runs.push(name);
        },
      });
      assert.ok(observed.replace([staging, box()]).success);
      const result = observed.staging.skins({
        staging: staging.id,
        body: "arm0",
        model: "box",
        interval: { start: 0.25, end: 1.0 },
      });
      assert.ok(result.success);
      assert.deepEqual(result.value, []);
      assert.equal(runs.filter((n) => n === "stagingCompilation.report").length, 0);
      assert.equal(runs.filter((n) => n === "stagingCompilation.pose").length, 0);

      // Positive control: riding barrier pulls in its sledge holder while skipping unrelated cart poses.
      const riding = createRidingBarrier({ demand: false });
      const ridingRuns: string[] = [];
      using ridingCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" || type === "service") ridingRuns.push(name);
        },
      });
      assert.ok(ridingCompiler.replace([riding, box()]).success);
      const skinBarrier = ridingCompiler.staging.skins({
        staging: riding.id,
        body: "barrier",
        model: "box",
        interval: { start: 0, end: 1.5 },
      });
      assert.ok(skinBarrier.success);
      const selectivePoses = ridingRuns.filter((n) => n === "stagingCompilation.pose").length;

      const fullRuns: string[] = [];
      using fullCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" || type === "service") fullRuns.push(name);
        },
      });
      assert.ok(fullCompiler.replace([riding, box()]).success);
      assert.ok(fullCompiler.staging.motion({ staging: riding.id }).success);
      const fullPoses = fullRuns.filter((n) => n === "stagingCompilation.pose").length;
      assert.ok(selectivePoses > 0 && selectivePoses < fullPoses, `${selectivePoses} vs ${fullPoses}`);
    } finally {
      session.close();
    }

    // Verify `recordSkins` directly forwards `outputs: [{ body: "arm0" }]` and `horizon: 1.0`.
    const answer = db.bind("", [])({}, (context) =>
      skins(context, {
        staging: { id: staging.id, scope: [], continues: null },
        body: "arm0",
        model: { target: "model", id: "box" },
        interval: { start: 0.25, end: 1.0 },
      }),
    );
    assert.equal(answer.success, false);
    assert.deepEqual(seenDemands, [{ outputs: [{ body: "arm0" }], horizon: 1.0 }]);
  } finally {
    db.close();
  }
});
