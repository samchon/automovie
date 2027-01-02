import { AutoMovieGeometryImplicitSkinning, AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanInput,
  IAutoMovieImplicitRegion,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRig,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import { AutoMovieKinematicsSkinKeys, AutoMovieKinematicsTieCarrying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerGenerator } from "../../index";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { finding } from "../diagnostics/finding";
import { createDatabase } from "../records/createDatabase";
import { box } from "../test/box";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { sequence } from "../test/sequence";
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

test("a new layer and a new fit keep the wearer, while a skin edit and undo use their own solvers", () => {
  const staging = createBarrierStaging();
  const rig = staging.bodies[1]!.rig;
  assert.ok(rig.type === "rig");
  const part = (id: string, height: number, strain?: number): IAutoMovieModelPart => ({
    id, name: id, attachedBone: null, transform: null, material: null,
    geometry: {
      type: "mesh",
      mesh: {
        positions: [0, 0, height, 1, 1, height, 0, 1, height],
        indices: [0, 1, 2], normals: null, uvs: null,
        skin: {
          influences: 1, joints: ["post", "bar"], boneIndices: [0, 1, 0], weights: [1, 1, 1],
          ...(strain !== undefined && { strain: { maximum: strain, radii: [0, 0] } }),
        },
      },
    },
  });
  const generator: IAutoMovieCompilerGenerator = {
    products: { outfit: ["scene", "fit"] } as IAutoMovieCompilerGenerator["products"],
    install: () => (request) => ({
      product: ((_subject: unknown, { type }: { type: string }) =>
        request.run<IAutoMovieModel | IAutoMovieGarmentStretchFit, "range">({}, (context) => {
          const number = (id: string) => Number(context.member("sequence", id)!.field("name")!.value);
          const height = number("layer");
          if (type === "scene") {
            const model: IAutoMovieModel = {
              id: "worn", name: "worn", origin: "generated", materials: [], asset: null, body: null,
              rig: { rig, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
              parts: [part("body", 0, number("strain")), part("layer.band", height)],
            };
            return { success: true, value: model };
          }
          assert.equal(type, "fit");
          const distance = number("distance");
          if (distance < 0)
            return {
              success: false, value: null,
              errors: [{
                domain: "compiler", severity: "error", kind: "range", producer: "outfit",
                path: "", segments: ["distance"], sources: [], iterations: [], value: distance,
                expected: "Nonnegative clearance", reason: "The layer crosses the skin.", fix: "Raise the layer.",
              }],
            };
          const fit: IAutoMovieGarmentStretchFit = {
            wearer: { skin: "body", obstacles: [] },
            layers: [{
              name: "band", color: { r: 1, g: 1, b: 1, a: 1, hex: null },
              positions: Float64Array.of(0, 0, height, 1, 1, height, 0, 1, height), indices: [0, 1, 2],
            }],
            update(posed, layers) {
              for (let i = 2; i < posed.length; i += 3) layers[0]![i] = posed[i]! + distance;
              return { success: true, regions: [] };
            },
          };
          return { success: true, value: fit };
        })) as never,
    }),
  };
  const open = () => {
    let builds = 0;
    let solves = 0;
    const compiler = new AutoMovieCompiler({
      generators: [generator],
      observe({ name, type }) {
        if (type === "execute" && name === "stagingCompilation.skins.wearer") ++builds;
        if (type === "execute" && name === "stagingCompilation.skins") ++solves;
      },
    });
    return {
      close: () => compiler.close(),
      ask(height: number, distance: number, strain: number, unrelated = "first") {
        assert.ok(compiler.replace([
          staging, { type: "outfit", id: "worn" } as unknown as IAutoMovieHumanInput,
          sequence("layer", String(height)), sequence("distance", String(distance)), sequence("strain", String(strain)),
          sequence("unrelated", unrelated),
        ]).success);
        builds = 0;
        solves = 0;
        const result = compiler.staging.skins({
          staging: staging.id, body: "barrier", interval: { start: 0, end: 0.01 },
          model: { target: "outfit" as "model", id: "worn" },
        });
        return { result, builds, solves };
      },
    };
  };
  const session = open();
  try {
    const shifts: number[] = [];
    let wearer: IAutoMovieSkinTrack | undefined;
    for (const [height, distance, strain, builds] of [
      [0.01, 0.03, 2, 1], [0.02, 0.03, 2, 0], [0.02, 0.05, 2, 0],
      [0.02, 0.05, 3, 1], [0.02, 0.05, 2, 0], [0.02, -1, 2, 0], [0.01, 0.03, 2, 0],
    ] as const) {
      const fresh = open();
      try {
        const control = fresh.ask(height, distance, strain);
        const current = session.ask(height, distance, strain);
        assert.deepEqual(current.result, control.result);
        assert.equal(control.builds, 1);
        assert.equal(current.builds, builds);
        if (distance < 0) {
          assert.ok(!current.result.success);
          assert.ok(current.result.errors.some(({ reason }) => reason === "The layer crosses the skin."));
          assert.ok(current.result.value !== null);
          continue;
        }
        assert.ok(current.result.success);
        const body = current.result.value.find(({ part }) => part === "body");
        assert.ok(body?.keys.length);
        if (strain === 2) {
          wearer ??= body;
          assert.deepEqual(body, wearer);
        }
        const band = current.result.value.find(({ part }) => part === "layer.band");
        assert.ok(band?.keys.length);
        shifts.push(band.keys[0]!.surface.shifts[2]!);
      } finally {
        fresh.close();
      }
    }
    assert.notEqual(shifts[0], shifts[1]);
    assert.notEqual(shifts[1], shifts[2]);
    assert.equal(shifts[0], shifts.at(-1));
    for (const unrelated of ["edited", "first"]) {
      const fresh = open();
      try {
        const current = session.ask(0.01, 0.03, 2, unrelated);
        const control = fresh.ask(0.01, 0.03, 2, unrelated);
        assert.deepEqual(current.result, control.result);
        assert.deepEqual([control.builds, control.solves], [1, 1]);
        assert.deepEqual([current.builds, current.solves], [0, 0]);
      } finally {
        fresh.close();
      }
    }
  } finally {
    session.close();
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
    const second = 0.713;
    for (const demand of [{ horizon: 2 }, { horizon: 2 }, { point: { second, side: "left" as const } }, { horizon: 2 }])
      db.bind("", [])({}, (context) =>
        skins(context, {
          staging: { id: staging.id, scope: [], continues: null, demand },
          body: "arm0",
          model: { target: "model", id: "box" },
          interval: { start: second, end: second },
        }),
      );
    assert.deepEqual(seenDemands.slice(1), [
      { outputs: [{ body: "arm0" }], point: { second } },
      { outputs: [{ body: "arm0" }], point: { second, side: "left" } },
    ]);
  } finally {
    db.close();
  }
});

test("#8707 deformed skin keys stay exact under empty/unrelated/partial/short caller demand and refuse unread motion", (): void => {
  const sides = 16;
  const rings = 17;
  const radius = 0.2;
  const positions: number[] = [];
  const normals: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  const vertexRegions: number[] = [];
  for (let ring: number = 0; ring < rings; ++ring) {
    const y: number = (2 * ring) / (rings - 1);
    const t: number = Math.min(1, Math.max(0, (y - 0.75) / 0.5));
    const child: number = t * t * (3 - 2 * t);
    for (let side: number = 0; side < sides; ++side) {
      const angle: number = (2 * Math.PI * side) / sides;
      positions.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
      normals.push(Math.cos(angle), 0, Math.sin(angle));
      boneIndices.push(0, 1, 0, 0);
      weights.push(1 - child, child, 0, 0);
      vertexRegions.push(ring < 8 ? 0 : ring > 8 ? 1 : -1);
      if (ring === rings - 1) continue;
      const a: number = ring * sides + side;
      const b: number = ring * sides + ((side + 1) % sides);
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const joints: IAutoMovieRig["joints"] = [{
    id: "fold",
    parent: "lower",
    child: "upper",
    frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: {
      type: "axes",
      axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -180, most: 180 }, rest: 0 }],
    },
  }];
  const tubeRig: IAutoMovieRig = {
    type: "rig",
    id: "tube-rig",
    joints,
    links: [{ id: "lower", mass: null, solids: [] }, { id: "upper", mass: null, solids: [] }],
  };
  const tubeAsset: Omit<IAutoMovieModel, "id"> = {
    name: "tube",
    origin: "generated",
    materials: [],
    asset: null,
    body: null,
    rig: {
      rig: tubeRig,
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    parts: [{
      id: "tube",
      name: "tube",
      material: null,
      attachedBone: null,
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions,
          normals,
          uvs: null,
          indices,
          skin: { joints: ["lower", "upper"], boneIndices, weights, method: "dual-quaternion" },
          contact: {
            regions: [0, 1].map((region): IAutoMovieImplicitRegion => {
              const field = AutoMovieGeometryImplicitSkinning.fitRegion(
                positions,
                normals,
                vertexRegions.flatMap((of, i): number[] => (of === region ? [i] : [])),
                [0, region, 0, 0, region + 1, 0],
                [region === 1, region === 0],
                40,
                0.05,
              );
              assert.ok(field);
              return field;
            }),
            vertexRegions,
            carriers: ["lower", "upper"],
            pairs: [[0, 1]],
            clearance: 0.00025,
          },
        },
      },
    }],
  };
  const suppliedTube: IAutoMovieSuppliedModel = {
    type: "supplied-model",
    id: "tube-model",
    source: { type: "asset", model: tubeAsset },
  };
  const staging: IAutoMovieStaging = {
    type: "staging",
    id: "tube-fold",
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "t2" },
    bodies: [
      { id: "tubeA", rig: tubeRig, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      { id: "otherB", rig: { ...tubeRig, id: "other-rig" }, fixed: true, start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    ],
    statements: [
      { type: "instant", id: "t0", at: { type: "second", second: 0 } },
      { type: "instant", id: "t1", at: { type: "second", second: 1 } },
      { type: "instant", id: "t2", at: { type: "second", second: 2 } },
      {
        type: "base",
        id: "fold-a",
        body: "tubeA",
        during: { type: "interval", from: { type: "instant", id: "t0" }, to: { type: "instant", id: "t2" } },
        pace: { type: "keyed" },
        keys: [
          { at: { type: "instant", id: "t0" }, values: [{ of: "fold", axis: "bend", value: 0, rate: 0 }] },
          { at: { type: "instant", id: "t1" }, values: [{ of: "fold", axis: "bend", value: 140, rate: 0 }] },
          { at: { type: "instant", id: "t2" }, values: [{ of: "fold", axis: "bend", value: 0, rate: 0 }] },
        ],
      },
    ],
  };

  let solves = 0;
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && name === "stagingCompilation.skins") ++solves;
    },
  });
  assert.ok(compiler.replace([suppliedTube, staging]).success);
  const baseReq = {
    staging: staging.id,
    body: "tubeA",
    model: { target: "supplied-model" as const, id: suppliedTube.id },
    interval: { start: 0, end: 2 },
  };
  const full = compiler.staging.skins(baseReq);
  assert.ok(full.success, JSON.stringify(full.success ? null : full.errors));
  assert.equal(full.value.length, 1);
  // Genuinely deformed skin produces nonzero shifts across the fold.
  assert.ok(full.value[0]!.keys.some(({ surface }) => surface.shifts.some((s) => Math.abs(s) > 0.01)));
  // The pictures between its solved surfaces are told once, with every answer that has these tracks.
  const undecided = ({ warnings = [] }: Pick<typeof full, "warnings">) => warnings.filter(({ kind, segments }) => kind === "undecided" && segments[0] === "model");
  assert.deepEqual(undecided(full).map(({ severity, segments }) => [severity, segments]), [["warning", ["model", "parts", "tube"]]]);
  assert.deepEqual(undecided(compiler.staging.skins(baseReq)), undecided(full));
  // Both ends of an interval are solved, so one of a single picture leaves nothing open.
  assert.deepEqual(undecided(compiler.staging.skins({ ...baseReq, interval: { start: 0.5, end: 0.53 } })), []);

  const second = 0.713;
  const picture = { ...baseReq, interval: { start: second, end: second } };
  solves = 0;
  const single = compiler.staging.skins(picture);
  assert.deepEqual(compiler.staging.skins(picture), single);
  assert.equal(solves, 1);
  {
    const trial = AutoMovieCompiler.createJobTrial();
    using observed = new AutoMovieCompiler({ trial: () => trial });
    assert.ok(observed.replace([suppliedTube, staging]).success);
    const cut = AutoMovieKinematicsSkinKeys.cut;
    using reservations = vi.spyOn(trial, "reserve");
    using cuts = vi.spyOn(AutoMovieKinematicsSkinKeys, "cut").mockImplementation((props) => {
      const bytes = props.motion.bodies[props.body]!.coordinates.byteLength;
      assert.ok(bytes > 0);
      assert.equal(reservations.mock.calls.at(-1)?.[0], bytes);
      assert.ok(trial.usage().live >= bytes);
      return cut(props);
    });
    assert.deepEqual(observed.staging.skins(picture), single);
    assert.deepEqual(observed.staging.skins(picture), single);
    assert.equal(cuts.mock.calls.length, 1);
    assert.equal(trial.usage().live, 0);
  }
  const fromSingle = compiler.staging.skins({ ...baseReq, interval: { start: second, end: 0.72 } });
  assert.ok(single.success && fromSingle.success);
  assert.deepEqual(single.value[0]!.keys, [fromSingle.value[0]!.keys[0]]);
  assert.equal(single.value[0]!.keys[0]!.second, second);
  assert.deepEqual(undecided(single), []);
  const invalid = compiler.staging.skins({ ...picture, demand: { point: { second: -1 } } });
  assert.ok(!invalid.success);
  assert.ok(invalid.errors.some(({ kind, segments }) =>
    kind === "range" && segments.join(".") === "demand.point.second",
  ));

  // Empty, unrelated-body, partial-channel, and shorter-horizon demands must all preserve exact deformed skin keys.
  for (const demand of [
    { outputs: [] as const },
    { outputs: [{ body: "otherB" }] as const },
    { outputs: [{ body: "tubeA", links: [] as const, channels: [] as const }] as const },
    { horizon: 0.25 },
  ]) {
    const res = compiler.staging.skins({ ...baseReq, demand });
    assert.ok(res.success, JSON.stringify(demand));
    assert.deepEqual(res.value, full.value, JSON.stringify(demand));
  }

  // Positive guard: if a motion source returns `motion.unread` overlapping the skin interval,
  // `recordSkins` refuses with an `"unsupported"` error instead of silently outputting rest.
  const fullMotion = compiler.staging.motion({ staging: staging.id });
  assert.ok(fullMotion.success);
  const unreadMotion: IAutoMovieStagedMotion = {
    ...fullMotion.value,
    unread: [{ body: 0, interval: { start: 0, end: 2 }, root: false, coordinates: Int32Array.of(0) }],
  };
  const db = createDatabase();
  try {
    const records = AutoMovieCompilerRecording.create({ registry: db });
    const skins = recordSkins(records, () => ({ success: true, value: unreadMotion }));
    const refused = db.bind("", [])({}, (context) =>
      skins(context, {
        staging: { id: staging.id, scope: [], continues: null },
        body: "tubeA",
        model: { target: "supplied-model", id: suppliedTube.id },
        interval: { start: 0, end: 2 },
      }),
    );
    assert.equal(refused.success, false);
    assert.ok(refused.errors.some((e) => e.kind === "unsupported"));
  } finally {
    db.close();
  }

  // A jump at the requested second has two different exact surfaces.
  const jump: IAutoMovieStaging = {
    ...staging,
    statements: staging.statements.map((one) => one.type !== "base" ? one : {
      ...one,
      keys: one.keys.map((key, index) => index === 0 ? key : {
        ...key,
        values: [{
          of: "fold", axis: "bend", value: index === 1 ? 140 : 0, rate: 0,
          incoming: { value: index === 1 ? 0 : 140, rate: 0 },
        }],
      }),
    }),
  };
  assert.ok(compiler.replace([suppliedTube, jump]).success);
  const surfaceAtJump = (start: number, end: number, side?: "left" | "right") => {
    const answer = compiler.staging.skins({
      ...baseReq, interval: { start, end },
      ...(side && { demand: { point: { second: start, side } } }),
    });
    assert.ok(answer.success);
    assert.deepEqual(undecided(answer), []);
    // The entire side is constant. A hold certifies its incoming endpoint exactly.
    const { keys } = answer.value[0]!;
    if (start === end) assert.equal(keys.length, 1);
    const key = keys[0]!;
    assert.equal(key.second, start);
    assert.equal(key.heldUntil, start === end ? undefined : end);
    // When the endpoint is also materialized, it must agree with the hold on every vertex.
    if (keys.length > 1) {
      assert.equal(keys.length, 2);
      assert.equal(keys[1]!.second, end);
      assert.deepEqual(keys[1]!.surface, key.surface);
    }
    return key.surface;
  };
  const incoming = surfaceAtJump(0.99, 1);
  const outgoing = surfaceAtJump(1, 1.01);
  assert.notDeepEqual(incoming, outgoing);
  assert.deepEqual(surfaceAtJump(1, 1), outgoing);
  assert.deepEqual(surfaceAtJump(1, 1, "left"), incoming);
  assert.deepEqual(surfaceAtJump(1, 1, "right"), outgoing);
  const afterBoth = solves;
  assert.deepEqual(surfaceAtJump(1, 1, "left"), incoming);
  assert.deepEqual(surfaceAtJump(1, 1, "right"), outgoing);
  assert.equal(solves, afterBoth);
  const terminal = surfaceAtJump(1.99, 2);
  assert.deepEqual(terminal, outgoing);
  assert.deepEqual(surfaceAtJump(2, 2), terminal);
  assert.deepEqual(surfaceAtJump(2, 2, "right"), terminal);

  // The middle row straddles the pivot with equal weights. Its raised neighbour
  // makes the fold change both the positions and the normals near a half turn.
  const strip = Array.from({ length: 14 }, (_, i) => Math.floor(i / 2));
  const folded: IAutoMovieSuppliedModel.IGeometry = {
    ...suppliedTube,
    source: { type: "asset", model: {
      ...tubeAsset,
      parts: [{
        ...tubeAsset.parts[0]!,
        geometry: { type: "mesh", mesh: {
          positions: strip.flatMap((row, i) => [i % 2 ? 0.1 : -0.1, 1 + (row - 3) / 10, row === 2 ? 0.1 : 0]),
          normals: null,
          uvs: null,
          indices: Array.from({ length: 6 }, (_, i) => {
            const a = 2 * i;
            return [a, a + 1, a + 2, a + 2, a + 1, a + 3];
          }).flat(),
          skin: {
            method: "linear",
            joints: ["lower", "upper"],
            boneIndices: strip.flatMap(() => [0, 1, 0, 0]),
            weights: strip.flatMap((row) => [1 - row / 6, row / 6, 0, 0]),
            correctives: {
              moved: [6, 7],
              folds: [{
                center: { x: 0, y: 1, z: 0 }, radius: { x: 0.4, y: 0.4, z: 0.4 },
                plateau: 0.5, share: 0.5, passes: 1, from: 0.1, to: 1,
                swings: [{ bone: "upper", parent: "lower", axis: { x: 0, y: 1, z: 0 }, toward: { x: 0, y: 0, z: 1 } }],
              }],
            },
          },
        } },
      }],
    } },
  };
  const comparisons: (() => void)[] = [];
  const residuals = (angle: number) => {
    const bend: IAutoMovieStaging = {
      ...staging,
      statements: staging.statements.map((one) => one.type !== "base" ? one : {
        ...one,
        keys: one.keys.map((key, i) => ({
          ...key, values: [{ of: "fold", axis: "bend", value: i === 1 ? angle : 0, rate: 0 }],
        })),
      }),
    };
    assert.ok(compiler.replace([folded, bend]).success);
    const motion = compiler.staging.motion({ staging: bend.id });
    assert.ok(motion.success);
    const body = motion.value.bodies.findIndex(({ id }) => id === baseReq.body);
    assert.ok(body >= 0);
    const cut = AutoMovieKinematicsSkinKeys.cut({ motion: motion.value, body, interval: { start: 0.99, end: 1 } });
    const { valuesAt } = AutoMovieKinematicsTieCarrying;
    const left = valuesAt(motion.value, body, 1, "left")[0]!;
    const right = valuesAt(motion.value, body, 1, "right")[0]!;
    const restarted = valuesAt(cut, 0, 1, "left")[0]!;
    for (const value of [left, right, restarted]) assert.ok(Math.abs(value - angle) <= bend.tolerance.angle);
    // The authored key starts the outgoing piece. Evaluate the incoming
    // polynomial separately so that a rounding difference has a known source.
    const curve = motion.value.curves[motion.value.bodies[body]!.coordinates[0]!]!;
    assert.equal(curve.kind, "scalar");
    const knot = curve.times.indexOf(1);
    assert.ok(knot > 0 && knot < curve.times.length - 1);
    const u = 1 - curve.times[knot - 1]!;
    const offset = 4 * (knot - 1);
    const k = curve.coefficients;
    const evaluated = ((k[offset + 3]! * u + k[offset + 2]!) * u + k[offset + 1]!) * u + k[offset]!;
    assert.equal(k[4 * knot], angle);
    assert.equal(right, angle);
    assert.equal(left, evaluated);
    assert.equal(restarted, evaluated);
    const model = folded.source.model;
    assert.ok(model.rig);
    const drawn = AutoMovieKinematicsSkinKeys.follow(motion.value.bodies[body]!.rig, model.rig);
    const prepared = AutoMovieGeometrySkinKeys.prepareModel(model);
    assert.equal(prepared.skins.length, 1);
    const expected = (second: number, values: Float64Array) => {
      const skin = prepared.skins[0]!;
      const pose = drawn.pose(values);
      const solved = skin.solve(pose);
      // Drawing lights the normals immediately. A published key lights the saved solve.
      const { missed } = skin.draw(pose);
      assert.equal(missed?.short, solved.missed?.short);
      assert.deepEqual(skin.shade(pose, solved).missed, missed);
      return [second, missed?.short, missed?.dulled] as const;
    };
    const read = (start: number, end: number, side?: "left" | "right") => {
      const result = compiler.staging.skins({ ...baseReq, interval: { start, end },
        ...(side && { demand: { point: { second: start, side } } }) });
      assert.ok(result.success);
      assert.equal(result.value.length, 1);
      return result.value[0]!.keys.map(({ second, surface }) => [second, surface.missed?.short, surface.missed?.dulled] as const);
    };
    const pair = read(0.99, 1);
    const incoming = read(1, 1, "left");
    const outgoing = read(1, 1, "right");
    assert.deepEqual(incoming, [expected(1, Float64Array.of(evaluated))]);
    assert.deepEqual(outgoing, [expected(1, Float64Array.of(angle))]);
    assert.deepEqual(incoming, [expected(1, valuesAt(motion.value, body, 1, "left"))]);
    assert.deepEqual(outgoing, [expected(1, valuesAt(motion.value, body, 1, "right"))]);
    assert.deepEqual(pair, [
      expected(0.99, valuesAt(cut, 0, 0.99, "right")),
      expected(1, valuesAt(cut, 0, 1, "left")),
    ]);
    assert.deepEqual(read(1, 1, "left"), incoming);
    assert.deepEqual(read(1, 1, "right"), outgoing);
    assert.deepEqual(read(1, 1), outgoing);
    assert.deepEqual(read(0, 0), [[0, undefined, undefined]]);
    assert.deepEqual(read(0.99, 1), pair);
    // `[0.99, 1]` ends on the incoming (`"left"`) limit at t = 1, where the
    // binary64 Hermite sum `3 * 179.9 - 2 * 179.9` is 1 ULP above `179.9`.
    const singles = [...read(0.99, 0.99), ...incoming];
    comparisons.push(() => assert.deepEqual(pair, singles,
      JSON.stringify({ angle, evaluated, left, right, restarted, pair, incoming, outgoing })));
    return pair;
  };
  const collapsed = residuals(179.9);
  assert.deepEqual(collapsed.map(([time]) => time), [0.99, 1]);
  for (const [, short, dulled] of collapsed) {
    assert.ok(short !== undefined && short > 1e-3);
    assert.ok(dulled !== undefined && dulled > 0.01);
  }
  assert.notDeepEqual(collapsed[0]!.slice(1), collapsed[1]!.slice(1));
  assert.deepEqual(residuals(90), [[0.99, undefined, undefined], [1, undefined, undefined]]);
  assert.deepEqual(residuals(179.9), collapsed);
  for (const compare of comparisons) compare();
});
